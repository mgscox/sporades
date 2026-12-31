import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, request as httpRequest } from "node:http";
import { mkdtemp, rm, truncate, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";

import { clientAddressBoundaryToken } from "../dist/client-address.js";
import { FILE_READ_HOOK_MAX_IN_FLIGHT } from "../dist/file-read-hook.js";
import { createPendingFileUpload, createPublicFileUrl } from "../dist/file-storage-runtime.js";
import { handleFileHttpRoute, prepareHttpSecurity } from "../dist/http-runtime.js";
import { openDevDatabase, runClientAccessKeyOperation } from "../dist/server-runtime-source.js";
import { capsule } from "../dist/server.js";

const CONTENTS = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");
const SIZE = CONTENTS.length;
const owner = { userId: "hook-owner", displayName: "hook-owner", email: "hook-owner@example.com", picture: null, isAuthenticated: true, isGuest: false, provider: "email" };
const TOKEN = "hook-owner-session";

/** An unbounded inbox: `next()` resolves with the next item, however early or late it arrives. */
function inbox() {
  const items = [];
  const waiting = [];
  return {
    items,
    push(item) { const resolve = waiting.shift(); if (resolve) resolve(item); else items.push(item); },
    next() { return items.length > 0 ? Promise.resolve(items.shift()) : new Promise((resolve) => { waiting.push(resolve); }); },
  };
}

async function openCapsule(directory, files) {
  const definition = capsule({ name: "file-read-hook", accessKeys: { scopes: ["files:read"] }, files });
  return await openDevDatabase(path.join(directory, "data.db"), "", {}, { name: definition.name, files: { storagePath: path.join(directory, "files") } }, definition, { serviceEnv: {} });
}

async function withHook(afterRead, fn) {
  const directory = await mkdtemp(path.join(tmpdir(), "sporades-file-read-hook-"));
  const database = await openCapsule(directory, { ...(afterRead ? { afterRead } : {}) });
  const warnings = inbox();
  const emit = database.log.emit.bind(database.log);
  database.log.emit = (entry) => {
    const result = emit(entry);
    if (entry.event.startsWith("file.read_hook.")) warnings.push(entry);
    return result;
  };
  const closedResponses = inbox();
  const server = createServer(async (request, response) => {
    response.once("close", () => closedResponses.push(response.statusCode));
    if (prepareHttpSecurity(database, request, response)) return;
    if (await handleFileHttpRoute(database, request, response)) return;
    response.writeHead(404).end("Unrouted");
  });
  try {
    await database.adapter.insertAuthUser({ id: owner.userId, ...owner, isAuthenticated: 1, isGuest: 0, createdAt: "2026-09-02T00:00:00.000Z" });
    await database.adapter.insertAuthSession({ token: TOKEN, userId: owner.userId, provider: owner.provider, createdAt: "2026-09-02T00:00:00.000Z", expiresAt: "2099-01-01T00:00:00.000Z" });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const pending = await createPendingFileUpload(database, owner, { file: { name: "episode.mp3", path: "/audio/episode.mp3", type: "audio/mpeg", size: SIZE } });
    assert.equal(pending.ok, true, pending.error?.message);
    assert.equal((await fetch(new URL(pending.data.uploadUrl, baseUrl), { method: "PUT", body: CONTENTS })).status, 200);
    assert.equal(await closedResponses.next(), 200);
    const file = pending.data.file;
    const published = await createPublicFileUrl(database, owner, file.id, { noExpiry: true });
    assert.equal(published.ok, true, published.error?.message);
    await fn({
      database, warnings, closedResponses, file,
      storedPath: path.join(directory, "files", file.id, file.version),
      privateRoute: { access: "private", url: `${baseUrl}/__sporades/files/private/${file.id}?v=${file.version}`, headers: { "x-sporades-session-token": TOKEN } },
      publicRoute: { access: "public", url: `${baseUrl}${published.data.publicUrl.url}`, headers: {} },
    });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await database.close();
    await rm(directory, { recursive: true, force: true });
  }
}

async function read(route, headers = {}, method = "GET") {
  const response = await fetch(route.url, { method, headers: { ...route.headers, ...headers } });
  return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
}

/** Starts a GET and resolves once the client has received body bytes, leaving the rest unread. */
async function startReading(route) {
  const request = httpRequest(route.url, { headers: route.headers });
  request.on("error", () => {});
  request.end();
  const [response] = await once(request, "response");
  response.on("error", () => {});
  await once(response, "readable");
  return { request, response };
}

function assertDeeplyFrozen(value) {
  if (value === null || typeof value !== "object") return;
  assert.equal(Object.isFrozen(value), true);
  Object.values(value).forEach(assertDeeplyFrozen);
}

test("files.afterRead describes 200, 206, 416 and HEAD responses from both File routes", async () => {
  const calls = inbox();
  await withHook((event, ctx) => { calls.push({ event, ctx }); }, async ({ database, file, privateRoute, publicRoute }) => {
    for (const route of [privateRoute, publicRoute]) {
      for (const [method, headers, expected] of [
        ["GET", {}, { status: 200, range: null, contentLength: SIZE, bytesSent: SIZE, completed: true }],
        ["GET", { range: "bytes=5-14" }, { status: 206, range: { start: 5, end: 14 }, contentLength: 10, bytesSent: 10, completed: true }],
        ["GET", { range: "bytes=9999-" }, { status: 416, range: null, contentLength: 0, bytesSent: 0, completed: true }],
        ["HEAD", {}, { status: 200, range: null, contentLength: SIZE, bytesSent: 0, completed: true }],
      ]) {
        const response = await read(route, headers, method);
        assert.equal(response.status, expected.status);
        assert.equal(response.headers.get("content-length"), String(expected.contentLength));
        assert.deepEqual(response.body, method === "HEAD" ? Buffer.alloc(0) : expected.range ? CONTENTS.subarray(5, 15) : expected.status === 200 ? CONTENTS : Buffer.alloc(0));

        const { event, ctx } = await calls.next();
        assert.deepEqual(event.response, expected);
        assert.equal(event.access, route.access);
        assert.equal(event.request.method, method);
        assert.equal(event.request.headers.range, headers.range);
        assert.equal("clientAddress" in event.request, false);
        const row = await database.adapter.selectFileById(file.id);
        assert.deepEqual(event.file, {
          id: file.id, path: "/audio/episode.mp3", bucket: file.bucket, owner: owner.userId, ownerId: owner.userId, status: "uploaded",
          size: SIZE, type: "audio/mpeg", name: "episode.mp3", originalName: "episode.mp3", version: file.version,
          createdAt: row.createdAt, updatedAt: row.updatedAt, deletedAt: null,
        });
        assert.equal(new Date(event.startedAt).toISOString(), event.startedAt);
        assert.equal(Number.isInteger(event.durationMs), true);
        assertDeeplyFrozen(event);
        assert.deepEqual(JSON.parse(JSON.stringify(event)), event);
        assert.deepEqual(Object.keys(ctx).sort(), ["app", "env", "log", "services"]);
        assert.equal(Object.isFrozen(ctx) && Object.isFrozen(ctx.env) && Object.isFrozen(ctx.log), true);
      }
    }
  });
});

test("files.afterRead never receives credentials, and names an Access-key read", async () => {
  const events = inbox();
  await withHook((event) => { events.push(event); }, async ({ database, privateRoute, publicRoute }) => {
    const probeToken = "a".repeat(64);
    const secrets = {
      authorization: "Bearer hidden-credential", cookie: "session=hidden-credential", "proxy-authorization": "Basic hidden-credential",
      "x-sporades-session-token": TOKEN, "x-sporades-connection-token": "hidden-credential", "x-sporades-host-probe": probeToken,
      "x-sporades-client-address-token": clientAddressBoundaryToken(probeToken), "x-sporades-client-address": "198.51.100.10",
      "x-api-key": "hidden-credential", "cf-access-jwt-assertion": "hidden-credential",
    };
    const visible = { "user-agent": "Podcatcher/1.0", "CF-IPCountry": "GB" };
    // The address is believed only with the Hosted proxy's proof.
    for (const hosted of [false, true]) {
      if (hosted) Object.assign(database, { securitySession: "hosted", runtimeProbeToken: probeToken });
      assert.equal((await read(publicRoute, { ...secrets, ...visible })).status, 200);
      const event = await events.next();
      assert.equal(event.request.headers["user-agent"], "Podcatcher/1.0");
      assert.equal(event.request.headers["cf-ipcountry"], "GB");
      assert.deepEqual(Object.keys(event.request.headers).filter((name) => name in secrets), []);
      assert.doesNotMatch(JSON.stringify(event), new RegExp(`hidden-credential|${TOKEN}|${probeToken}|${clientAddressBoundaryToken(probeToken)}`));
      assert.equal(event.request.clientAddress, hosted ? "198.51.100.10" : undefined);
    }

    database.fileAccessKeyRead = { scopes: ["files:read"] };
    const issued = await runClientAccessKeyOperation(database, owner, { type: "accessKeys.issue", input: { name: "reader", grants: ["files:read"] } }, TOKEN);
    assert.equal(issued.error, null);
    assert.equal((await read({ url: privateRoute.url, headers: { authorization: `Bearer ${issued.data.token}` } })).status, 200);
    const event = await events.next();
    assert.equal(event.access, "access-key");
    assert.equal(JSON.stringify(event).includes(issued.data.token), false);
  });
});

test("files.afterRead counts only the bytes handed over before a client disconnects", async () => {
  const events = inbox();
  await withHook((event) => { events.push(event); }, async ({ database, storedPath, privateRoute, publicRoute }) => {
    const openStream = database.fileStorage.openFileVersionStream;
    for (const route of [privateRoute, publicRoute]) {
      let release;
      const released = new Promise((resolve) => { release = resolve; });
      database.fileStorage.openFileVersionStream = async () => Readable.from((async function* () {
        yield CONTENTS.subarray(0, 10);
        await released;
      })());
      const { request } = await startReading(route);
      request.destroy();
      const event = await events.next();
      release();
      assert.deepEqual(event.response, { status: 200, range: null, contentLength: SIZE, bytesSent: 10, completed: false });
    }

    // Real storage, held back by backpressure: far larger than any socket buffer.
    database.fileStorage.openFileVersionStream = openStream;
    const largeSize = 512 * 1024 * 1024;
    await truncate(storedPath, largeSize);
    const { request } = await startReading(publicRoute);
    request.destroy();
    const { response } = await events.next();
    assert.equal(response.contentLength, largeSize);
    assert.equal(response.completed, false);
    assert.ok(response.bytesSent < largeSize, `${response.bytesSent} bytes were counted for a client that stopped reading`);
  });
});

test("files.afterRead reports a storage failure part-way as incomplete", async () => {
  const events = inbox();
  await withHook((event) => { events.push(event); }, async ({ database, publicRoute }) => {
    let fail;
    const received = new Promise((resolve) => { fail = resolve; });
    database.fileStorage.openFileVersionStream = async () => Readable.from((async function* () {
      yield CONTENTS.subarray(0, 10);
      await received;
      throw new Error("storage went away");
    })());
    const { response } = await startReading(publicRoute);
    const closed = new Promise((resolve) => { response.once("close", resolve); });
    fail();
    response.resume();
    const event = await events.next();
    await closed;
    assert.equal(response.complete, false);
    assert.deepEqual(event.response, { status: 200, range: null, contentLength: SIZE, bytesSent: 10, completed: false });
  });
});

test("a failing files.afterRead is logged and leaves responses intact", async () => {
  let fail;
  await withHook((...args) => fail(...args), async ({ warnings, publicRoute, file }) => {
    for (const failure of [() => { throw new Error("hook broke"); }, async () => { throw new Error("hook broke"); }]) {
      fail = failure;
      const response = await read(publicRoute);
      assert.equal(response.status, 200);
      assert.deepEqual(response.body, CONTENTS);
      const warning = await warnings.next();
      assert.equal(warning.event, "file.read_hook.failed");
      assert.equal(warning.level, "warn");
      assert.deepEqual(warning.data, { fileId: file.id, code: null, message: "hook broke" });
    }
  });
});

test("the response does not wait for files.afterRead, and events past the bound are dropped", async () => {
  const calls = inbox();
  await withHook((event) => new Promise((settle) => { calls.push({ event, settle }); }), async ({ warnings, closedResponses, publicRoute }) => {
    const numbered = async (number) => {
      const response = await read(publicRoute, { "x-read": String(number) });
      assert.deepEqual(response.body, CONTENTS);
      assert.equal(await closedResponses.next(), 200);
    };
    for (const episode of [1, 2]) {
      const held = [];
      // Every one of these responses completes while its handler, and all before it, are unsettled.
      for (let index = 0; index < FILE_READ_HOOK_MAX_IN_FLIGHT; index++) {
        await numbered(`held-${index}`);
        held.push(await calls.next());
      }
      await numbered("dropped-first");
      const warning = await warnings.next();
      assert.equal(warning.event, "file.read_hook.saturated");
      assert.equal(warning.level, "warn");
      assert.deepEqual(warning.data, { maxInFlight: FILE_READ_HOOK_MAX_IN_FLIGHT });
      await numbered("dropped-second");
      // The bound frees a slot when a handler settles, and this read then reaches the hook.
      held[0].settle();
      await numbered(`after-${episode}`);
      const admitted = await calls.next();
      assert.equal(admitted.event.request.headers["x-read"], `after-${episode}`, "dropped events are never delivered later");
      assert.deepEqual(warnings.items, [], "one warning covers the whole episode");
      for (const call of [...held, admitted]) call.settle();
    }
  });
});

test("files.afterRead hears nothing about a 404", async () => {
  const events = inbox();
  await withHook((event) => { events.push(event); }, async ({ closedResponses, storedPath, privateRoute, publicRoute }) => {
    const refuse = async (route) => {
      for (const [headers, method] of [[{}, "GET"], [{ range: "bytes=0-3" }, "GET"], [{}, "HEAD"]]) {
        assert.equal((await read(route, headers, method)).status, 404);
        // A report would be queued by the time the server has closed this response, ahead of the next read's.
        assert.equal(await closedResponses.next(), 404);
      }
    };
    await refuse({ url: privateRoute.url, headers: { "x-sporades-session-token": "someone-else" } });
    await refuse({ url: publicRoute.url.replace(/v=.*/, "v=stale"), headers: {} });
    await refuse({ url: publicRoute.url.replace(/public\/[^?]+/, "public/absent"), headers: {} });
    assert.equal((await read(publicRoute, { "x-read": "served" })).status, 200);
    assert.equal(await closedResponses.next(), 200);
    assert.equal((await events.next()).request.headers["x-read"], "served");

    const served = await read(privateRoute, { "x-read": "still-served" });
    assert.equal(served.status, 200);
    assert.equal((await events.next()).request.headers["x-read"], "still-served");
    await unlink(storedPath);
    assert.equal(await closedResponses.next(), 200);
    await refuse(privateRoute);
    assert.deepEqual(events.items, []);
  });
});

test("a Capsule without files.afterRead installs no hook, and a non-function is refused at startup", async () => {
  await withHook(null, async ({ database, publicRoute }) => {
    assert.equal(database.fileReadHook, null);
    assert.deepEqual((await read(publicRoute)).body, CONTENTS);
  });
  const directory = await mkdtemp(path.join(tmpdir(), "sporades-file-read-hook-invalid-"));
  try {
    for (const afterRead of [null, "afterRead", {}, true]) {
      await assert.rejects(openCapsule(directory, { afterRead }), { code: "INVALID_FILE_READ_HOOK" });
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
