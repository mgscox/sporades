import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, request as httpRequest } from "node:http";
import { mkdtemp, rm, truncate, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";

import {
  contentTypeForFile,
  createPendingFileUpload,
  createPublicFileUrl,
  createS3CompatibleFileStorageAdapter,
  revokePublicFileUrl,
} from "../dist/file-storage-runtime.js";
import { handleFileHttpRoute, prepareHttpSecurity } from "../dist/http-runtime.js";
import { openDevDatabase, runClientAccessKeyOperation } from "../dist/server-runtime-source.js";
import { capsule } from "../dist/server.js";
import { withFakeS3CompatibleService } from "./support/fake-s3-compatible-service.js";

const CONTENTS = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");
const SIZE = CONTENTS.length;
const owner = { userId: "range-owner", displayName: "range-owner", email: "range-owner@example.com", picture: null, isAuthenticated: true, isGuest: false, provider: "email" };
const TOKEN = "range-owner-session";

async function withFileServer(fn, { storageEndpoint = null } = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), "sporades-file-range-"));
  const definition = capsule({ name: "file-range", accessKeys: { scopes: ["files:read"] }, files: { accessKeys: { read: { scopes: ["files:read"] } } } });
  const storagePath = path.join(directory, "files");
  const config = storageEndpoint
    ? { name: definition.name, services: { storage: { kind: "storage", engine: "minio" } } }
    : { name: definition.name, files: { storagePath } };
  const serviceEnv = storageEndpoint ? {
    SPORADES_SERVICE_STORAGE_ENGINE: "minio",
    SPORADES_SERVICE_STORAGE_ENDPOINT: storageEndpoint,
    SPORADES_SERVICE_STORAGE_BUCKET: "sporades-files",
    SPORADES_SERVICE_STORAGE_REGION: "eu-west-2",
    SPORADES_SERVICE_STORAGE_ACCESS_KEY: "sporades",
    SPORADES_SERVICE_STORAGE_SECRET_KEY: "sporades-minio-local-secret",
    SPORADES_SERVICE_STORAGE_NAMESPACE: "file-range",
  } : {};
  const database = await openDevDatabase(path.join(directory, "data.db"), "", {}, config, definition, { serviceEnv });
  const server = createServer(async (request, response) => {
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
    const upload = async (contents = CONTENTS, type = "audio/mpeg") => {
      const pending = await createPendingFileUpload(database, owner, { file: { name: "episode.mp3", path: "/audio/episode.mp3", type, size: contents.length } });
      assert.equal(pending.ok, true, pending.error?.message);
      const response = await fetch(new URL(pending.data.uploadUrl, baseUrl), { method: "PUT", body: contents });
      assert.equal(response.status, 200, await response.text());
      const file = pending.data.file;
      const published = await createPublicFileUrl(database, owner, file.id, { noExpiry: true });
      assert.equal(published.ok, true, published.error?.message);
      return {
        file,
        publicUrlId: published.data.publicUrl.id,
        storedPath: path.join(storagePath, file.id, file.version),
        routes: [
          { name: "private", url: `${baseUrl}/__sporades/files/private/${file.id}?v=${file.version}`, headers: { "x-sporades-session-token": TOKEN } },
          { name: "public", url: `${baseUrl}${published.data.publicUrl.url}`, headers: {} },
        ],
      };
    };
    await fn({ database, upload });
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

async function assertRangeContract(upload) {
  const { routes } = await upload();
  for (const route of routes) {
    const full = await read(route);
    assert.equal(full.status, 200, route.name);
    assert.deepEqual(full.body, CONTENTS);
    assert.equal(full.headers.get("content-length"), String(SIZE));
    assert.equal(full.headers.get("accept-ranges"), "bytes");
    assert.equal(full.headers.get("content-range"), null);
    assert.equal(full.headers.get("content-type"), "audio/mpeg");
    assert.equal(full.headers.get("cache-control"), "private, max-age=31536000, immutable");

    for (const [range, start, end] of [
      ["bytes=0-9", 0, 9],
      ["bytes=5-5", 5, 5],
      ["bytes=10-", 10, SIZE - 1],
      ["bytes=0-", 0, SIZE - 1],
      ["bytes=-4", SIZE - 4, SIZE - 1],
      ["bytes=-9999", 0, SIZE - 1],
      ["bytes=30-9999", 30, SIZE - 1],
      ["Bytes=1-2", 1, 2],
    ]) {
      const partial = await read(route, { range });
      assert.equal(partial.status, 206, `${route.name} ${range}`);
      assert.equal(partial.headers.get("content-range"), `bytes ${start}-${end}/${SIZE}`);
      assert.equal(partial.headers.get("content-length"), String(end - start + 1));
      assert.equal(partial.headers.get("accept-ranges"), "bytes");
      assert.equal(partial.headers.get("content-type"), "audio/mpeg");
      assert.equal(partial.headers.get("cache-control"), "private, max-age=31536000, immutable");
      assert.deepEqual(partial.body, CONTENTS.subarray(start, end + 1), `${route.name} ${range}`);
    }

    for (const range of [`bytes=${SIZE}-`, "bytes=9999-10000", "bytes=-0"]) {
      const unsatisfiable = await read(route, { range });
      assert.equal(unsatisfiable.status, 416, `${route.name} ${range}`);
      assert.equal(unsatisfiable.headers.get("content-range"), `bytes */${SIZE}`);
      assert.equal(unsatisfiable.headers.get("cache-control"), "private, no-store", "a refusal must not be cached as the File");
      assert.equal(unsatisfiable.body.length, 0);
    }

    for (const headers of [
      { range: "bytes=9-5" },
      { range: "bytes=-" },
      { range: "bytes=a-b" },
      { range: "bytes=0-1,4-5" },
      { range: "items=0-5" },
      { range: "bytes=0-5", "if-range": '"some-validator"' },
      { range: "bytes=0-5", "if-range": "Wed, 02 Sep 2026 00:00:00 GMT" },
    ]) {
      const ignored = await read(route, headers);
      assert.equal(ignored.status, 200, `${route.name} ${JSON.stringify(headers)}`);
      assert.equal(ignored.headers.get("content-range"), null);
      assert.deepEqual(ignored.body, CONTENTS);
    }

    for (const headers of [{}, { range: "bytes=0-5" }]) {
      const head = await read(route, headers, "HEAD");
      assert.equal(head.status, 200, route.name);
      assert.equal(head.body.length, 0);
      const comparable = (source) => [...source].filter(([name]) => !["connection", "date", "keep-alive"].includes(name));
      assert.deepEqual(comparable(head.headers), comparable(full.headers), "HEAD describes the full GET");
    }
  }
}

test("private and public File routes serve single byte ranges and HEAD from local storage", async () => {
  await withFileServer(async ({ upload }) => await assertRangeContract(upload));
});

test("private and public File routes serve single byte ranges and HEAD from S3-compatible storage", async () => {
  await withFakeS3CompatibleService(async ({ endpoint, requests }) => {
    await withFileServer(async ({ upload }) => {
      await assertRangeContract(upload);
      const { routes } = await upload();
      requests.length = 0;
      assert.equal((await read(routes[0], { range: "bytes=2-4" })).status, 206);
      assert.deepEqual(requests.map((request) => [request.method, request.headers.range]), [["HEAD", undefined], ["GET", "bytes=2-4"]],
        "only the requested bytes leave object storage");
    }, { storageEndpoint: endpoint });
  });
});

test("S3-compatible storage refuses to relabel a whole object as a range", async () => {
  await withFakeS3CompatibleService(async ({ endpoint }) => {
    const adapter = createS3CompatibleFileStorageAdapter({ endpoint, bucket: "sporades-files", region: "eu-west-2", accessKey: "sporades", secretKey: "sporades-minio-local-secret", namespace: "no-range" });
    await adapter.writeFileVersion({ fileId: "file", version: "v1", bytes: CONTENTS });
    await assert.rejects(adapter.openFileVersionStream({ fileId: "file", version: "v1", range: { start: 0, end: 3 } }), /did not return the requested byte range/);
    await assert.rejects(adapter.statFileVersion({ fileId: "absent", version: "v1" }), { code: "ENOENT" });
  }, { ignoreRange: true });
});

test("an empty File has no satisfiable range", async () => {
  await withFileServer(async ({ upload }) => {
    const { routes } = await upload(Buffer.alloc(0));
    for (const route of routes) {
      const full = await read(route);
      assert.equal(full.status, 200);
      assert.equal(full.headers.get("content-length"), "0");
      const refused = await read(route, { range: "bytes=0-" });
      assert.equal(refused.status, 416);
      assert.equal(refused.headers.get("content-range"), "bytes */0");
      assert.equal((await read(route, { range: "bytes=-5" })).status, 200);
    }
  });
});

test("Access-key reads stay no-store for ranges, HEAD and unsatisfiable ranges", async () => {
  await withFileServer(async ({ database, upload }) => {
    const { routes: [route] } = await upload();
    const issued = await runClientAccessKeyOperation(database, owner, { type: "accessKeys.issue", input: { name: "reader", grants: ["files:read"] } }, TOKEN);
    assert.equal(issued.error, null);
    const keyed = { url: route.url, headers: { authorization: `Bearer ${issued.data.token}` } };
    for (const [headers, method, status] of [[{}, "GET", 200], [{ range: "bytes=0-3" }, "GET", 206], [{}, "HEAD", 200], [{ range: "bytes=99-" }, "GET", 416]]) {
      const response = await read(keyed, headers, method);
      assert.equal(response.status, status);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(response.headers.get("pragma"), "no-cache");
    }
    for (const method of ["GET", "HEAD"]) {
      const denied = await read({ url: route.url, headers: { authorization: "Bearer malformed" } }, { range: "bytes=0-3" }, method);
      assert.equal(denied.status, 401);
    }
  });
});

test("denied, revoked, expired, stale and missing Files stay 404 for ranges and HEAD", async () => {
  await withFileServer(async ({ database, upload }) => {
    const { file, routes: [privateRoute, publicRoute], publicUrlId, storedPath } = await upload();
    const attempts = [[{}, "GET"], [{ range: "bytes=0-3" }, "GET"], [{ range: "bytes=9999-" }, "GET"], [{}, "HEAD"]];
    const assertNotFound = async (route, reason) => {
      for (const [headers, method] of attempts) {
        const response = await read(route, headers, method);
        assert.equal(response.status, 404, `${reason}: ${method} ${JSON.stringify(headers)}`);
        assert.equal(response.headers.get("content-range"), null);
        assert.equal(response.body.toString(), method === "HEAD" ? "" : "Not found");
      }
    };
    await assertNotFound({ url: privateRoute.url, headers: { "x-sporades-session-token": "someone-else" } }, "another actor");
    await assertNotFound({ url: publicRoute.url.replace(/v=.*/, "v=stale"), headers: {} }, "stale version");

    const expired = await createPublicFileUrl(database, owner, file.id, { noExpiry: true });
    const selectPublicFileRow = database.adapter.selectPublicFileRow;
    database.adapter.selectPublicFileRow = async function (id) {
      return { ...await Reflect.apply(selectPublicFileRow, this, [id]), expiresAt: "2020-01-01T00:00:00.000Z" };
    };
    await assertNotFound({ url: new URL(expired.data.publicUrl.url, publicRoute.url).href, headers: {} }, "expired");
    database.adapter.selectPublicFileRow = selectPublicFileRow;

    assert.equal((await read(publicRoute, { range: "bytes=0-3" })).status, 206);
    assert.equal((await revokePublicFileUrl(database, owner, publicUrlId)).ok, true);
    await assertNotFound(publicRoute, "revoked");

    assert.equal((await read(privateRoute, {}, "HEAD")).status, 200);
    await unlink(storedPath);
    await assertNotFound(privateRoute, "missing bytes");
  });
});

test("File bytes reach the client while storage is still producing them", async () => {
  await withFileServer(async ({ database, upload }) => {
    const { routes } = await upload();
    for (const route of routes) {
      let firstChunkReceived;
      const received = new Promise((resolve) => { firstChunkReceived = resolve; });
      database.fileStorage.openFileVersionStream = async () => Readable.from((async function* () {
        yield CONTENTS.subarray(0, 10);
        // A buffering route would deadlock here: it cannot respond until the source has ended.
        await received;
        yield CONTENTS.subarray(10);
      })());
      const response = await fetch(route.url, { headers: route.headers });
      const chunks = [];
      for await (const chunk of response.body) {
        chunks.push(chunk);
        firstChunkReceived();
      }
      assert.deepEqual(Buffer.concat(chunks), CONTENTS);
    }
  });
});

test("a client that disconnects releases the storage stream without reading the rest of the File", async () => {
  await withFileServer(async ({ database, upload }) => {
    const { routes, storedPath } = await upload();
    // Sparse, and far larger than any socket buffer, so unread bytes can only be held back by backpressure.
    const largeSize = 512 * 1024 * 1024;
    await truncate(storedPath, largeSize);
    const openStream = database.fileStorage.openFileVersionStream.bind(database.fileStorage);
    for (const route of routes) {
      for (const range of [undefined, "bytes=1000-"]) {
        let opened;
        const streamOpened = new Promise((resolve) => { opened = resolve; });
        database.fileStorage.openFileVersionStream = async (input) => {
          const stream = await openStream(input);
          opened({ stream, closed: new Promise((resolve) => { stream.once("close", resolve); }) });
          return stream;
        };
        const request = httpRequest(route.url, { headers: { ...route.headers, ...(range ? { range } : {}) } });
        request.end();
        const [response] = await once(request, "response");
        assert.equal(response.statusCode, range ? 206 : 200);
        await once(response, "readable");
        const { stream, closed } = await streamOpened;
        response.on("error", () => {});
        request.destroy();
        await closed;
        assert.equal(stream.destroyed, true);
        assert.ok(stream.bytesRead < largeSize - 1000, `${stream.bytesRead} bytes were read for a client that stopped reading`);
      }
    }
  });
});

test("only passive media types are served inline", () => {
  for (const [declared, served] of [
    ["audio/mpeg", "audio/mpeg"], ["audio/mp3", "audio/mpeg"], ["audio/mp4", "audio/mp4"], ["audio/m4a", "audio/mp4"],
    ["audio/x-m4a", "audio/mp4"], ["audio/aac", "audio/aac"], ["audio/x-aac", "audio/aac"], ["audio/ogg; codecs=opus", "audio/ogg"],
    ["audio/opus", "audio/ogg"], ["audio/wav", "audio/wav"], ["audio/x-wav", "audio/wav"], ["audio/wave", "audio/wav"],
    ["audio/vnd.wave", "audio/wav"], ["audio/flac", "audio/flac"], ["audio/x-flac", "audio/flac"], ["audio/webm", "audio/webm"],
    ["VIDEO/MP4", "video/mp4"], ["video/x-m4v", "video/mp4"], ["video/webm", "video/webm"], ["image/png", "image/png"],
  ]) assert.equal(contentTypeForFile(declared), served, declared);
  for (const declared of ["text/html", "image/svg+xml", "application/xml", "text/xml", "application/xhtml+xml", "application/pdf", "text/javascript", "text/css", "audio/unknown", "video/unknown", "", null]) {
    assert.equal(contentTypeForFile(declared), "application/octet-stream", String(declared));
  }
});
