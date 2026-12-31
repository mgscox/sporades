import { endpointErrorResponseHeaders } from "./endpoint-error.js";
// The Capsule runtime's HTTP and security policy domain: the CORS and CSP posture every response
// carries, the origin and host-header validation behind it, the request body reader and its size
// limit, the generic response writers, and the two routes the runtime owns outright — the health
// probe and the File route. Batch 8 of the migration ADR-0041 records. Every body here is
// byte-identical to the one that stood in `server-runtime-source.ts`.
//
// **The domain is 44 function declarations and three type aliases, established by closing the reference graph
// rather than by matching names.** At Ticket 04 the moved set was 32 declarations: the ~17 name-sweep
// estimate was close to twice too small. Twelve functions have joined this module since, so the current
// count is 44. The historical error was in shape rather than
// in size, and in one direction only for once: nothing a name sweep collects here belongs to
// another domain, but ten declarations in that historical moved set answered to no HTTP-shaped name.
//
// Three of those historical ten are the reason the estimate was low rather than merely imprecise.
// `writeEndpointResult`, `writeEndpointError` and `endpointResponseError` are named for the
// endpoint layer and are pure HTTP response plumbing: between them they set a status code, choose a
// content type, serialize an error envelope and refuse a malformed handler response, and they
// reference nothing outside this file but `isPayloadTooLargeError`, which is also this domain's. A
// name sweep for `*Http*`, `cors` or `csp` takes none of them. A *content* sweep — which top-level
// declarations touch `writeHead`, `response.end`, a `content-type` literal or an HTTP status — takes
// all three and finds nothing else this domain does not already have, which is what settled the
// boundary. Leaving them would have stranded `routeSporadesAuth` a second time, for the same reason
// batch 6's two file routes were stranded here: the writer, not the route, is the blocker.
//
// **The reverse-graph pass flags entry points with no in-domain caller and rejects none of
// them.** Batch 6 established that pass and batch 7 sharpened it — it flags entry points and
// foreigners alike, and only reading the body separates them. Every one here is an
// entry point: `prepareHttpSecurity`, `readJsonRequest`, `writeUnhandledHttpError`,
// `injectPageConnectionToken`, `routeRuntimeHealth` and `handleFileHttpRoute` are called by the two
// servers (`src/cli/sporades.ts` and the generated bundle's boot program); `websocketOriginAllowed`
// and `resolveOAuthRequestOrigin` by `createWebSocketHub`; `writeEndpointResult` by `routeEndpoint`;
// and the four OAuth entry points below travel on to `auth-runtime.ts`. That the pass rejected
// nothing is not evidence it was unnecessary: it is the pass that proved `checkRuntimeSqlite` is
// this domain's rather than the adapters', because its one caller is `createRuntimeHealthResult`
// and nothing else in the repository reaches it except a test.
//
// **What could not leave, and what holds it.** One function of this domain is still in the
// monolith: `routeEndpoint`. It reaches `runEndpoint`, and `runEndpoint` reaches
// `createMutationContext`, `createContextHolder` and `createEndpointDatabaseApi` by three
// independent two- and three-step paths — the composition core that ticket 04 names as what
// `server-runtime-source.ts` retains. That is batch 4's case rather than batch 5's: the chain closes
// at ticket 05 and at no batch on the list, so batch 9 should not expect to clear it. The three
// writers it calls moved anyway and it imports them back, which is the same trade batch 6 made in
// the other direction when it left `handleFileHttpRoute` behind.
//
// **The five OAuth functions batch 3 left behind are freed by this move, and four of them are not
// here.** ADR-0041 records six auth functions blocked by the HTTP layer. All six leave the monolith
// in this batch, which makes this batch 5's case rather than batch 4's — a named blocker that did
// clear. Five go to `auth-runtime.ts` as riders, where the rest of their domain already is:
// `routeSporadesAuth`, `beginOAuthSignIn`, `readOAuthCallbackParameters`,
// `oauthFormContentTypeValid` and `resolvePasswordResetConfig`. They import four names from this
// module and nothing else of it.
//
// The sixth, `resolveOAuthRequestOrigin`, is here rather than there, and the reason is content
// rather than convenience. Its body resolves and validates a request origin against the CORS
// policy's `publicOrigin`, the `Host` header and the two `X-Forwarded-*` headers; it references
// `normalizeOrigin`, `singleHttpHeader` and `validatedRequestHost` and not one auth name. The
// "OAuth" in its name records its first caller, not its subject, and its second caller is
// `createWebSocketHub`, which is not an auth path at all. Batch 6's rule applies to a function's
// own body as well as to its neighbours: layout is not membership, and neither is a name.
//
// **This module and `auth-runtime.ts` import each other, and that is a real domain edge rather than
// an accident of the split.** `handleFileHttpRoute` serves the private File route, which means it
// authenticates: it reads the session token header and calls `resolveAnonymousSession` before it
// will hand back a row. Auth in turn needs this module's four HTTP primitives. The cycle is safe
// for the reason ES module cycles usually are not a problem and is worth stating rather than
// leaving to be rediscovered: every binding across it is a hoisted `function` declaration, and
// every use is inside a body that runs on a request rather than at module initialization, so
// neither module reads a name of the other's before both are initialized. esbuild resolves the
// cycle when it bundles the migrated set into the carried IIFE and again when it builds `bin/`.
//
// **What is exported and what is not.** 25 of the 47 declarations are exported and 22 are private, against 7
// exported and all 32 registered before the move. Under the emitted list every function had to be
// an entry in `SERVER_RUNTIME_SOURCE_FUNCTIONS` or become a `ReferenceError` in a deployed Capsule,
// so "private" was not available to this domain. It is now: the whole CSP construction
// (`defaultRuntimeCspDirectives`, `serializeCspDirectives`), the origin and header predicates
// (`requestOriginAllowed`, `isSameOriginRequest`, `validatedRequestHost`, `isLocalDevOrigin`,
// `appendVaryHeader`, `sanitizeResponseHeaders`), the payload-limit error pair, the health-result
// builder and the three low-level response writers are named in no list at all.
// `serializeCspDirectives` is this module's census sentinel in
// `test/database-adapter-engine-seam.test.js` for that reason — it is private, and no honest edit
// removes it while `prepareHttpSecurity` still sets a CSP header.
//
// The exports are not a designed interface. They are the names something outside this file still
// resolves, in three groups:
//
//   - What the two servers call: `prepareHttpSecurity`, `interpretHttpRequestTarget`,
//     `writeInvalidHttpRequestTarget`, `readJsonRequest`, `writeUnhandledHttpError`,
//     `injectPageConnectionToken`, `isDocumentNavigationRequest`, `routeConnectionToken`,
//     `routeRuntimeHealth` and `handleFileHttpRoute`.
//   - What the monolith calls: `requestTarget` (`routeEndpoint` and `createWebSocketHub`),
//     `emitHttpFailureLog`, `writeEndpointError` and `writeEndpointResult`
//     (`routeEndpoint`), `readLimitedRequestBody` (`readEndpointBody`), `resolveHttpMaxBodyBytes`
//     and `resolveRuntimeSecurityPolicy` (`openDevDatabase`), and `resolveRuntimeSecurityPolicy`,
//     `websocketOriginAllowed` and `resolveOAuthRequestOrigin` (`createWebSocketHub`).
//   - What `auth-runtime.ts` imports: `normalizeOrigin`, `readLimitedRequestBody`, `requestTarget`,
//     `singleHttpHeader` and `writeEndpointError`.
//
// `boundedRequestTargetPath` stays private because only this module uses it to redact failure-log paths.
//
// `checkRuntimeSqlite` is exported for a test rather than for a caller, as it was before the move.
//
// Upgrade denials use Node's ServerResponse to retain ordinary HTTP serialization and headers.
// Static builtin imports are supported by the module graph (ADR-0042's constraint has expired).

import { ServerResponse, type IncomingHttpHeaders, type IncomingMessage, type OutgoingHttpHeaders } from "node:http";
import { randomBytes } from "node:crypto";
import { parse as parseHtml, type DefaultTreeAdapterTypes } from "parse5";
import { cspReportDirectives, hstsHeader, validateHttpHardening } from "./http-security-config.js";
import type { Duplex } from "node:stream";
import type { Socket } from "node:net";
import { traceRuntimeOperation } from "./runtime-request-context.js";
import type { HelperError } from "./runtime-errors.js";
import { emitAuthDeniedLog, resolveAnonymousSession } from "./auth-runtime.js";
import { accessKeyGrantsSatisfyScopes } from "./auth-admission.js";
import { matchHttpAdmissionRule } from "./admission-policy.js";
import { trustedClientAddress } from "./client-address.js";
import { createAdmissionRateLimiter } from "./admission-rate-limit.js";
import {
  accessKeyAuthenticationError, emitAccessKeyAdmittedAudit,
  recordAccessKeyUsage, resolveAccessKeyCredential,
} from "./access-keys-runtime.js";
import {
  checkRuntimeFileStorage, completePendingFileUpload, contentTypeForFile, fileRowForActor,
} from "./file-storage-runtime.js";
import { checkClamavRuntime } from "./file-ingress-runtime.js";
import { commandError } from "./runtime-errors.js";
import { attachmentContentDisposition, consumeSealedEndpointFileAttachment, isGuardedAttachmentHttpResponse, markGuardedAttachmentHttpResponse } from "./endpoint-file-response.js";

// Redeclared rather than imported, as every migrated module redeclares them: they are erased by
// tsc, so they create no top-level binding for esbuild to rename and cannot collide with the
// monolith's copies the way a `const` would (ADR-0041).
type LooseRecord = Record<string, any>;
type RuntimeConfig = LooseRecord;

const CLIENT_REQUEST_ERROR_CODES = new Set([
  "INVALID_JSON_REQUEST",
  "OAUTH_INVALID_CALLBACK",
  "OAUTH_INVALID_STATE",
  "OAUTH_PROVIDER_MISMATCH",
  "OAUTH_UNKNOWN_PROVIDER",
]);

// These two moved out of the monolith entirely rather than being redeclared, because nothing
// outside this domain referenced either: `RuntimeSecurityPolicy` was read by `prepareHttpSecurity`,
// `resolveRuntimeSecurityPolicy`, `requestOriginAllowed` and `websocketOriginAllowed`, and
// `RuntimeRequestLike` by the three origin predicates and `resolveOAuthRequestOrigin`. Exported
// because `declaration: true` will not emit a signature that names a private type.
export type RuntimeSecurityPolicy = {
  hsts?: string;
  cors: {
    sameOrigin: boolean;
    publicDev: boolean;
    allowedOrigins: string[];
    allowedOriginPatterns: string[];
    requireExplicitCrossOrigin: boolean;
    publicOrigin: string | null;
    publicAliases: string[];
  };
  csp: {
    mode: string;
    header: string;
    directives: Record<string, string[] | string>;
    nonce?: boolean;
    reportTo?: "observability";
  };
};
export type RuntimeRequestLike = {
  headers: IncomingHttpHeaders | LooseRecord;
  socket?: any;
};

export type InterpretedHttpRequestTarget = {
  form: "absolute" | "asterisk" | "origin";
  pathname: string;
  url: URL;
};

// Node exposes the HTTP request-target, not a URL relative to this process. In particular, feeding
// `//host/path` to `new URL(target, base)` turns the first path segment into an authority. Build an
// origin-form URL by concatenating a fixed authority instead, so repeated leading slashes remain a
// literal route path everywhere the runtime routes or admits an upgrade.
export function interpretHttpRequestTarget(target: unknown, method: unknown): InterpretedHttpRequestTarget | null {
  if (typeof target !== "string" || target.length === 0 || /[\u0000-\u001F\u007F]/.test(target)) return null;
  const requestMethod = typeof method === "string" ? method.toUpperCase() : "";
  if (target === "*") {
    if (requestMethod !== "OPTIONS") return null;
    return { form: "asterisk", pathname: "*", url: new URL("http://sporades.invalid/*") };
  }
  try {
    if (target.startsWith("/")) {
      const pathname = target.split(/[?#]/, 1)[0];
      if (/%(?![0-9A-Fa-f]{2})/.test(pathname)) return null;
      return { form: "origin", pathname, url: new URL(`http://sporades.invalid${target}`) };
    }
    if (!/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(target)) return null;
    if (target.includes("\\")) return null;
    const url = new URL(target);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.host || url.username || url.password) return null;
    const afterAuthority = target.slice(target.indexOf("://") + 3);
    const pathStart = afterAuthority.search(/[/?#]/);
    const pathname = pathStart === -1 || afterAuthority[pathStart] !== "/" ? "/" : afterAuthority.slice(pathStart).split(/[?#]/, 1)[0];
    if (/%(?![0-9A-Fa-f]{2})/.test(pathname)) return null;
    return { form: "absolute", pathname, url };
  } catch {
    return null;
  }
}

const admissionLimiters = new WeakMap<object, ReturnType<typeof createAdmissionRateLimiter>>();
/** Canonical HTTP admission and trusted-client quotas; genuine controls dispatch first. */
export function routeHttpAdmission(
  database: LooseRecord,
  request: Pick<IncomingMessage, "url" | "method" | "rawHeaders" | "headers">,
  response: Pick<ServerResponse, "writeHead" | "end">,
  target?: InterpretedHttpRequestTarget,
  transport: "http" | "websocket" = "http",
) {
  const runtime = database.admissionPolicy;
  if (!runtime) return false;
  const generation = runtime.current();
  if (!generation) return false;
  let rule: ReturnType<typeof matchHttpAdmissionRule> = null;
  let routeClass: "ordinary" | "capsule-transport" | "invalid" = "invalid";
  let recorded = false;
  const record = (outcome: "admitted" | "denied" | "rate-limited") => {
    if (recorded) return;
    recorded = true;
    runtime.evidence?.decision({ digest: generation.digest, ruleId: rule?.id ?? null, action: rule?.action.kind ?? null,
      outcome, transport, routeClass,
      sessionKind: ["dev", "public-dev", "container", "hosted"].includes(database.securitySession) ? database.securitySession : "dev",
    }, database.log?.emit ? (data: any) => database.log.emit({ category: "platform", event: "admission.decision", level: "info", message: "Request admission decision sample", data }) : undefined);
  };
  try {
    // Snapshot once: a request sees one complete validated immutable generation.
    let limiter = runtime.rateLimiter ?? admissionLimiters.get(runtime);
    if (!limiter) { limiter = createAdmissionRateLimiter(); admissionLimiters.set(runtime, limiter); }
    limiter.reconcile(generation);
    if (generation.policy.rules.length === 0) { routeClass = "ordinary"; record("admitted"); return false; }
    const parsed = target ?? requestTarget(request);
    const raw = request.url ?? "/";
    // HTTP request targets have no fragment. Do not let URL silently strip or repair input.
    if (raw.includes("#")) throw new Error("Invalid admission target.");
    if (parsed.form === "absolute") {
      const authority = raw.slice(raw.indexOf("://") + 3).split(/[/?#]/, 1)[0];
      if (!authority || /\s/.test(authority)) throw new Error("Invalid admission authority.");
    }
    const queryStart = raw.indexOf("?");
    const address = trustedClientAddress(database, request);
    routeClass = parsed.pathname === "/__sporades/ws" ? "capsule-transport" : "ordinary";
    rule = matchHttpAdmissionRule(generation, {
      method: request.method ?? "",
      pathname: parsed.pathname,
      query: queryStart === -1 ? "" : raw.slice(queryStart + 1),
      rawHeaders: request.rawHeaders,
      trustedAddress: address,
    });
    if (!rule) { record("admitted"); return false; }
    if (rule.action.kind === "rate-limit") {
      if (!address) throw new Error("Missing trusted admission address.");
      const retryAfter = limiter.consume(rule.id, address, rule.action.limit, rule.action.windowMs);
      if (!retryAfter) { record("admitted"); return false; }
      record("rate-limited");
      response.writeHead(429, {
        "cache-control": "no-store", "retry-after": String(retryAfter),
        "content-type": "text/plain; charset=utf-8", "content-length": "18", connection: "close",
      });
      response.end("Too Many Requests\n");
      return true;
    }
  } catch { /* Malformed or unsupported admission input has the same opaque denial. */ }
  record("denied");
  response.writeHead(403, {
    "cache-control": "no-store",
    "content-type": "text/plain; charset=utf-8",
    "content-length": "10",
    connection: "close",
  });
  response.end("Forbidden\n");
  return true;
}

export function requestTarget(request: Pick<IncomingMessage, "url" | "method">) {
  const target = interpretHttpRequestTarget(request.url ?? "/", request.method);
  if (!target) {
    const error: any = new Error("Invalid HTTP request target.");
    error.code = "INVALID_HTTP_REQUEST_TARGET";
    throw error;
  }
  return target;
}

/** Apply HTTP admission before any upgrade, including unsupported Capsule paths. */
export function routeWebSocketAdmission(database: LooseRecord, request: IncomingMessage, socket: Duplex) {
  const target = interpretHttpRequestTarget(request.url ?? "/", request.method);
  // These GET targets belong exclusively to the existing control dispatch. They have
  // no WebSocket transport; reject without reading a generation or counting quotas.
  if (request.method === "GET" && (target?.pathname === "/__sporades/health/runtime" || target?.pathname === "/__sporades/connection-token")) {
    socket.destroy();
    return true;
  }
  if (!database.admissionPolicy) return false;
  const response = new ServerResponse(request);
  // An upgrade socket no longer has the HTTP server's ordinary error handling.
  // Buffering a denial can race a client reset; own both error surfaces before
  // end() or assignSocket() can flush, and keep failures local to this connection.
  const closeConnection = () => { response.destroy(); socket.destroy(); };
  response.on("error", closeConnection);
  // Install the ordinary response headers, but never auto-answer upgrade preflight.
  prepareHttpSecurity(database, request, response, () => true);
  if (!routeHttpAdmission(database, request, response, target ?? undefined, "websocket")) return false;
  // Denial is buffered until admission completes. No response owns an accepted socket.
  socket.on("error", closeConnection);
  socket.once("close", () => response.destroy());
  response.once("finish", () => { if (!socket.destroyed) socket.end(); });
  if (socket.destroyed || !socket.writable || socket.writableEnded) {
    closeConnection();
    return true;
  }
  try { response.assignSocket(socket as Socket); }
  catch { closeConnection(); }
  return true;
}

function boundedRequestTargetPath(target: unknown) {
  const withoutQuery = String(target ?? "/").split(/[?#]/, 1)[0];
  const absolute = /^[A-Za-z][A-Za-z0-9+.-]*:\/\//.exec(withoutQuery);
  const afterAuthority = absolute ? withoutQuery.slice(absolute[0].length) : withoutQuery;
  const pathStart = absolute ? afterAuthority.indexOf("/") : 0;
  const path = absolute ? (pathStart === -1 ? "/" : afterAuthority.slice(pathStart)) : withoutQuery;
  return path.replace(/[\u0000-\u001F\u007F]/g, "�").slice(0, 1_024) || "/";
}

export function writeInvalidHttpRequestTarget(database: LooseRecord, request: IncomingMessage, response: Pick<ServerResponse, "writeHead" | "end">) {
  const error: any = new Error("Invalid HTTP request target.");
  error.code = "INVALID_HTTP_REQUEST_TARGET";
  emitHttpFailureLog(database, request, error);
  response.writeHead(400, { "content-type": "text/plain; charset=utf-8", connection: "close" });
  response.end("Bad request");
}

export async function readJsonRequest(request: IncomingMessage, limitSource: LooseRecord | number | null = null): Promise<LooseRecord> {
  const raw = (await readLimitedRequestBody(request, limitSource)).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

export async function readLimitedRequestBody(request: any, limitSource: LooseRecord | number | null = null) {
  const maxBytes = resolveHttpMaxBodyBytes(limitSource);
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > maxBytes) {
      throw createPayloadTooLargeError(maxBytes);
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

export function resolveHttpMaxBodyBytes(source: LooseRecord | number | null = null) {
  const configured = typeof source === "number"
    ? source
    : Number(source?.httpMaxBodyBytes ?? source?.http?.maxBodyBytes ?? source?.config?.http?.maxBodyBytes);
  return Number.isInteger(configured) && configured > 0 ? configured : 1024 * 1024;
}

function createPayloadTooLargeError(maxBytes: number) {
  const error: HelperError = new Error("Request body is too large.");
  error.code = "PAYLOAD_TOO_LARGE";
  error.hint = `Send a request body at or below ${maxBytes} bytes, or raise http.maxBodyBytes in sporades.json.`;
  return error;
}

function isPayloadTooLargeError(error: any) {
  return error?.code === "PAYLOAD_TOO_LARGE";
}

export function writeUnhandledHttpError(database: LooseRecord, request: IncomingMessage, response: ServerResponse<IncomingMessage>, error: any) {
  emitHttpFailureLog(database, request, error);
  if (isPayloadTooLargeError(error)) {
    response.writeHead(413, { "content-type": "application/json; charset=utf-8" });
    response.end(`${JSON.stringify({ ok: false, data: null, error: { code: error.code, message: error.message, hint: error.hint } })}\n`);
    return;
  }
  response.writeHead(500, { "content-type": "application/json; charset=utf-8" });
  response.end(`${JSON.stringify({
    ok: false,
    data: null,
    error: {
      message: "Internal server error.",
      hint: "Check server logs and retry the request.",
    },
  })}\n`);
}

export function emitHttpFailureLog(database: LooseRecord, request: IncomingMessage | LooseRecord, error: any, context: LooseRecord = {}) {
  try {
    const target = request.url ?? context.path ?? "/";
    const path = boundedRequestTargetPath(target);
    database.log?.emit?.({
      category: "platform",
      event: "http.request.failed",
      level: "error",
      message: isPayloadTooLargeError(error) ? "HTTP request body exceeded the configured limit." : "HTTP request failed.",
      request: {
        method: request.method ?? context.method ?? null,
        path,
      },
      data: {
        code: error?.code ?? null,
        message: error?.message ?? String(error),
        hint: error?.hint ?? null,
        stack: error?.stack ?? null,
        ...(context.attribution ?? (request as LooseRecord).__sporadesAccessKeyAttribution ?? {}),
      },
    });
  } catch {
    // A best-effort failure log must never replace the request failure it describes.
  }
}

const pageNonces = new WeakMap<object, string>();

export function prepareHttpSecurity(database: { securityPolicy?: RuntimeSecurityPolicy }, request: IncomingMessage, response: ServerResponse<IncomingMessage> & { req: IncomingMessage; }, admitPreflight?: () => boolean) {
  const policy = database.securityPolicy ?? resolveRuntimeSecurityPolicy({});
  const directives = { ...policy.csp.directives };
  if (policy.csp.nonce) {
    const nonce = randomBytes(32).toString("base64");
    pageNonces.set(response, nonce);
    for (const name of ["script-src", "script-src-elem"]) {
      if (name === "script-src-elem" && directives[name] === undefined) continue;
      const values = directives[name] ?? [];
      const sources = Array.isArray(values) ? values : values.split(/\s+/);
      directives[name] = [...sources.filter(value => value !== "'none'"), `'nonce-${nonce}'`, "'strict-dynamic'"];
    }
  }
  const originalWriteHead = response.writeHead.bind(response);
  response.writeHead = ((statusCode: number, statusMessageOrHeaders?: string | OutgoingHttpHeaders, maybeHeaders?: OutgoingHttpHeaders) => {
    const statusMessage = typeof statusMessageOrHeaders === "string" ? statusMessageOrHeaders : undefined;
    const inputHeaders = statusMessage ? maybeHeaders : typeof statusMessageOrHeaders === "string" ? {} : statusMessageOrHeaders;
    const supplied = sanitizeResponseHeaders({ ...(response.getHeaders?.() ?? {}), ...inputHeaders });
    const headers: OutgoingHttpHeaders = {
      ...supplied,
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "x-frame-options": "DENY",
      "permissions-policy": "camera=(), microphone=(), geolocation=()",
      "cross-origin-opener-policy": "same-origin",
      [policy.csp.header]: serializeCspDirectives(directives),
      ...(policy.hsts ? { "strict-transport-security": policy.hsts } : {}),
    };
    // Multiple CSP policies are enforced independently (intersection), never merged
    // by directive: neither the endpoint nor the platform can weaken the other.
    const suppliedCsp = supplied[policy.csp.header];
    if (suppliedCsp) headers[policy.csp.header] = [
      ...(Array.isArray(suppliedCsp) ? suppliedCsp.map(String) : [String(suppliedCsp)]),
      serializeCspDirectives(directives),
    ];
    if (isGuardedAttachmentHttpResponse(response)) {
      delete headers["content-security-policy-report-only"];
      delete headers["access-control-allow-origin"];
      delete headers["access-control-allow-credentials"];
      delete headers["access-control-expose-headers"];
      headers["content-type"] = "application/octet-stream";
      headers["cache-control"] = "private, no-store";
      headers.pragma = "no-cache";
      headers["x-content-type-options"] = "nosniff";
      headers["content-security-policy"] = "sandbox";
      headers["cross-origin-resource-policy"] = "same-origin";
    } else {
      const origin = request.headers.origin;
      if (requestOriginAllowed(policy, request)) {
        headers["access-control-allow-origin"] = policy.cors.publicDev ? "*" : String(origin);
        if (!policy.cors.publicDev) {
          headers.vary = appendVaryHeader(headers.vary, "Origin");
        }
      }
    }
    if (statusMessage) {
      return originalWriteHead(statusCode, statusMessage, headers);
    }
    return originalWriteHead(statusCode, headers);
  }) as typeof response.writeHead;

  if (request.method === "OPTIONS" && request.headers.origin && request.headers["access-control-request-method"]) {
    // CORS preflight is HTTP traffic too; policy denial precedes its automatic reply.
    if (admitPreflight?.()) return true;
    const headers: OutgoingHttpHeaders = {
      "content-length": "0",
    };
    if (requestOriginAllowed(policy, request)) {
      headers["access-control-allow-origin"] = policy.cors.publicDev ? "*" : String(request.headers.origin);
      headers["access-control-allow-methods"] = "GET,POST,PUT,DELETE,OPTIONS";
      headers["access-control-allow-headers"] = String(
        request.headers["access-control-request-headers"] ?? "content-type,x-sporades-session-token",
      );
      headers["access-control-max-age"] = "600";
      if (!policy.cors.publicDev) {
        headers.vary = "Origin";
      }
    }
    response.writeHead(204, headers);
    response.end();
    return true;
  }

  return false;
}

export function resolveRuntimeSecurityPolicy(config: RuntimeConfig = {}): RuntimeSecurityPolicy {
  const security = config.security ?? {};
  validateHttpHardening(security, config.observability);
  const cors = security.cors ?? {};
  const csp = security.csp ?? {};
  const session = config.__sporadesSession ?? "container";
  const publicDev = session === "public-dev";
  const dev = session === "dev" || publicDev;
  const configuredOrigins = Array.isArray(cors.allowedOrigins) ? cors.allowedOrigins.filter((origin: any) => typeof origin === "string") : [];
  const publicOrigin = normalizeOrigin(config.__sporadesPublicOrigin);
  const directives = {
    ...defaultRuntimeCspDirectives(),
    ...(csp.directives && typeof csp.directives === "object" && !Array.isArray(csp.directives) ? csp.directives : {}),
    ...cspReportDirectives(csp),
  };
  const mode = csp.mode === "enforce" ? "enforce" : "report-only";

  return {
    ...(session === "hosted" && security.hsts ? {
      hsts: hstsHeader(security.hsts),
    } : {}),
    cors: {
      sameOrigin: !publicDev,
      publicDev,
      allowedOrigins: publicDev ? ["*"] : configuredOrigins,
      allowedOriginPatterns: dev && !publicDev ? ["http://localhost:*", "http://127.0.0.1:*"] : [],
      requireExplicitCrossOrigin: !dev && configuredOrigins.length === 0,
      publicOrigin,
      publicAliases: session === "hosted" && publicOrigin && Array.isArray(config.__sporadesPublicAliases)
        ? config.__sporadesPublicAliases.filter((origin: unknown) => typeof origin === "string" && origin.startsWith("https://") && normalizeOrigin(origin) === origin)
        : [],
    },
    csp: {
      mode,
      header: mode === "enforce" ? "content-security-policy" : "content-security-policy-report-only",
      directives,
      ...(csp.nonce === true ? { nonce: true } : {}),
      ...(csp.reportTo === "observability" ? { reportTo: "observability" } : {}),
    },
  };
}

function defaultRuntimeCspDirectives(): Record<string, string[]> {
  return {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "connect-src": ["'self'", "ws:", "wss:"],
    "font-src": ["'self'", "data:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
}

function serializeCspDirectives(directives: Record<string, unknown>) {
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${Array.isArray(values) ? values.join(" ") : String(values)}`)
    .join("; ");
}

export function renderPageHtml(html: string | Buffer, response: object, token?: string, database?: LooseRecord) {
  const nonce = pageNonces.get(response);
  if (!nonce && token === undefined) return html;
  const source = typeof html === "string" ? html : html.toString("utf8");
  const rendered = nonce ? source.replaceAll("%SPORADES_NONCE%", nonce) : source;
  return token === undefined ? rendered : injectPageConnectionToken(rendered, token, database, nonce);
}

/** Every runtime-injected script carries the response nonce so nonce mode never needs 'unsafe-inline'. */
export function injectPageConnectionToken(html: string, token: string, database?: LooseRecord, nonce?: string) {
  const attribute = nonce ? ` nonce="${nonce}"` : "";
  const script = `<script${attribute}>window.__SPORADES_CONNECTION_TOKEN=${JSON.stringify(token)};</script>${database?.observability?.enabled ? `<script${attribute} src="/__sporades/observe.js"></script>` : ""}`;
  // Use the browser's HTML parsing rules: tag-like text in comments, quoted
  // attributes, raw-text elements or templates is not the document's head.
  // Splice at its source location without serializing or changing author HTML.
  const document = parseHtml(html, { sourceCodeLocationInfo: true });
  const root = document.childNodes.find((node): node is DefaultTreeAdapterTypes.Element => "tagName" in node && node.tagName === "html");
  const head = root?.childNodes.find((node): node is DefaultTreeAdapterTypes.Element => "tagName" in node && node.tagName === "head");
  const headEnd = head?.sourceCodeLocation?.startTag?.endOffset;
  if (headEnd !== undefined) {
    return `${html.slice(0, headEnd)}\n${script}${html.slice(headEnd)}`;
  }
  // An omitted head is valid HTML. Executable markup before its doctype makes
  // browsers ignore the doctype and enter quirks mode, changing Capsule layout.
  // Keep the original prologue (including comments and quoted doctype values)
  // ahead of the scripts; the parser then creates the implicit head for us.
  // Scan comments once, without backtracking when there is no doctype.
  let start = html.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (start < html.length) {
    const code = html.charCodeAt(start);
    if (code === 32 || code === 9 || code === 10 || code === 12 || code === 13) {
      start++;
      continue;
    }
    if (!html.startsWith("<!--", start)) break;
    const end = html.indexOf("-->", start + 4);
    if (end === -1) break;
    start = end + 3;
  }
  const doctype = /^<!doctype[\t\n\f\r ](?:[^>"']|"[^"]*"|'[^']*')*>/i.exec(html.slice(start));
  const offset = doctype ? start + doctype[0].length : 0;
  return `${html.slice(0, offset)}${script}\n${html.slice(offset)}`;
}

export function isDocumentNavigationRequest(request: Pick<IncomingMessage, "headers">) {
  return request.headers["sec-fetch-dest"] === "document";
}

export function routeConnectionToken(
  request: Pick<IncomingMessage, "method" | "url" | "headers" | "socket">,
  response: Pick<ServerResponse, "writeHead" | "end">,
  createConnectionToken: (currentToken?: string) => string,
) {
  const target = requestTarget(request);
  if (request.method !== "GET" || target.pathname !== "/__sporades/connection-token") return false;
  const origin = request.headers.origin;
  if (request.headers["x-sporades-connection-token-request"] !== "1" || (origin && !isSameOriginRequest(request, origin))) {
    response.writeHead(403, {
      "cache-control": "no-store",
      "content-type": "application/json; charset=utf-8",
      "cross-origin-resource-policy": "same-origin",
      pragma: "no-cache",
    });
    response.end(JSON.stringify({ error: "Forbidden" }));
    return true;
  }
  response.writeHead(200, {
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
    "cross-origin-resource-policy": "same-origin",
    pragma: "no-cache",
  });
  const currentToken = request.headers["x-sporades-connection-token"];
  response.end(JSON.stringify({ token: createConnectionToken(typeof currentToken === "string" ? currentToken : undefined) }));
  return true;
}

function requestOriginAllowed(policy: RuntimeSecurityPolicy, request: RuntimeRequestLike) {
  const origin = request.headers.origin;
  if (!origin) {
    return false;
  }
  if (policy.cors.publicDev) {
    return true;
  }
  if (policy.cors.publicOrigin && normalizeOrigin(origin) === policy.cors.publicOrigin) {
    return true;
  }
  if (policy.cors.publicAliases?.includes(String(origin)) && isSameOriginRequest(request, String(origin))) {
    return true;
  }
  if (policy.cors.allowedOrigins.includes("*") || policy.cors.allowedOrigins.includes(origin)) {
    return true;
  }
  if (!policy.cors.publicOrigin && policy.cors.sameOrigin && isSameOriginRequest(request, origin)) {
    return true;
  }
  return policy.cors.allowedOriginPatterns.length > 0 && isLocalDevOrigin(origin);
}

export function websocketOriginAllowed(policy: RuntimeSecurityPolicy, request: RuntimeRequestLike) {
  if (!request.headers.origin) {
    return !policy.cors.publicOrigin;
  }
  return requestOriginAllowed(policy, request);
}

function isSameOriginRequest(request: RuntimeRequestLike, origin: string) {
  const host = request.headers["x-forwarded-host"] ?? request.headers.host;
  if (!host) {
    return false;
  }
  const protocol = request.headers["x-forwarded-proto"] ?? (request.socket?.encrypted ? "https" : "http");
  return origin === `${protocol}://${host}`;
}

export function normalizeOrigin(value: any) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function resolveOAuthRequestOrigin(policy: LooseRecord, request: RuntimeRequestLike) {
  const configuredOrigin = normalizeOrigin(policy?.cors?.publicOrigin);
  const originHeader = normalizeOrigin(singleHttpHeader(request.headers.origin));
  const hostHeader = singleHttpHeader(request.headers.host);
  const forwardedHost = singleHttpHeader(request.headers["x-forwarded-host"]);
  const forwardedProto = singleHttpHeader(request.headers["x-forwarded-proto"])?.toLowerCase() ?? null;
  if (
    (request.headers.host !== undefined && !hostHeader) ||
    (request.headers.origin !== undefined && !singleHttpHeader(request.headers.origin)) ||
    (request.headers["x-forwarded-host"] !== undefined && !forwardedHost) ||
    (request.headers["x-forwarded-proto"] !== undefined && !forwardedProto)
  ) return null;

  if (configuredOrigin) {
    const candidateOrigins = [configuredOrigin, ...(policy.cors.publicAliases ?? [])];
    const selectedOrigin = candidateOrigins.find((candidate: string) => {
      const parsed = new URL(candidate);
      return validatedRequestHost(hostHeader, parsed.protocol) === parsed.host;
    });
    if (!selectedOrigin) return null;
    const configured = new URL(selectedOrigin);
    if (originHeader && originHeader !== selectedOrigin) return null;
    if (validatedRequestHost(hostHeader, configured.protocol) !== configured.host) return null;
    if (forwardedHost && validatedRequestHost(forwardedHost, configured.protocol) !== configured.host) return null;
    if (forwardedProto && `${forwardedProto}:` !== configured.protocol) return null;
    return selectedOrigin;
  }

  if (forwardedHost || forwardedProto) return null;
  const protocol = request.socket?.encrypted === true ? "https:" : "http:";
  const host = validatedRequestHost(hostHeader, protocol);
  if (!host) return null;
  const actualOrigin = `${protocol}//${host}`;
  if (originHeader && originHeader !== actualOrigin) return null;
  return actualOrigin;
}

export function singleHttpHeader(value: any) {
  if (Array.isArray(value)) {
    if (value.length !== 1) return null;
    value = value[0];
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes(",")) return null;
  return trimmed;
}

function validatedRequestHost(value: any, protocol: string) {
  if (typeof value !== "string" || !/^[A-Za-z0-9.:[\]-]+$/.test(value)) return null;
  try {
    const url = new URL(`${protocol}//${value}`);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.host.toLowerCase();
  } catch {
    return null;
  }
}

function isLocalDevOrigin(origin: string | URL) {
  try {
    const parsed = new URL(origin);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function appendVaryHeader(existing: unknown, value: string) {
  if (!existing) {
    return value;
  }
  const parts = String(existing)
    .split(",")
    .map((part) => part.trim().toLowerCase());
  return parts.includes(value.toLowerCase()) ? String(existing) : `${existing}, ${value}`;
}

function sanitizeResponseHeaders(headers: OutgoingHttpHeaders | LooseRecord) {
  const entries = headers instanceof Map ? headers.entries() : Object.entries(headers ?? {});
  return Object.fromEntries(
    [...entries].filter(([name]) => {
      const normalized = String(name).toLowerCase();
      return normalized !== "x-powered-by" && normalized !== "server";
    }).map(([name, value]) => [String(name).toLowerCase(), value]),
  );
}

export async function handleFileHttpRoute(database: LooseRecord, request: IncomingMessage, response: ServerResponse<IncomingMessage> & { req: IncomingMessage; }, websocketHub: any = null) {
  const target = requestTarget(request);
  const requestUrl = target.url;
  const uploadMatch = target.pathname.match(/^\/__sporades\/uploads\/([^/]+)$/);
  if (uploadMatch && request.method === "PUT") {
    const result = await completePendingFileUpload(database, uploadMatch[1], request, websocketHub);
    writeJsonHttpResponse(response, result.ok ? 200 : 400, result);
    return true;
  }

  const privateMatch = target.pathname.match(/^\/__sporades\/files\/private\/([^/]+)$/);
  if (privateMatch && (request.method === "GET" || request.method === "HEAD")) {
    const token = request.headers["x-sporades-session-token"];
    const sessionToken = Array.isArray(token) ? token[0] : (token ?? null);
    const accessKeyPolicy = database.fileAccessKeyRead ?? null;
    const hasAuthorization = request.headers.authorization !== undefined ||
      (Array.isArray(request.rawHeaders) && request.rawHeaders.some((name, index) => index % 2 === 0 && String(name).toLowerCase() === "authorization"));
    let admittedWithAccessKey = false;
    try {
      let auth: LooseRecord;
      let credential;
      if (accessKeyPolicy && hasAuthorization) {
        const admission = await resolveAccessKeyCredential(database, request, token ?? null);
        if (!admission) throw accessKeyAuthenticationError("missing");
        auth = admission.auth;
        credential = admission.credential;
        admittedWithAccessKey = true;
        traceRuntimeOperation("sporades.auth.admit", () => {
          if (!accessKeyGrantsSatisfyScopes(admission.grants, accessKeyPolicy.scopes)) {
            const error: any = commandError("Forbidden.", "Use an Access key permitted for this File operation.", "FORBIDDEN");
            error.sporadesAuthDenialLogData = {
              requirement: "file-access-key-scopes",
              handler: { kind: "file", path: target.pathname },
              actor: { userId: auth.userId, provider: auth.provider, isAuthenticated: true, isGuest: false },
            };
            error.sporadesAccessKeyFailure = "forbidden";
            throw error;
          }
        });
        emitAccessKeyAdmittedAudit(database, { kind: "file", auth, credential }, admission.record);
        await recordAccessKeyUsage(database, admission);
      } else {
        if (accessKeyPolicy && sessionToken === null) throw accessKeyAuthenticationError("missing");
        const session = await resolveAnonymousSession(database, sessionToken);
        auth = Object.freeze({ ...session.auth });
        credential = Object.freeze({ kind: "session" });
      }
      if (admittedWithAccessKey) {
        response.setHeader("cache-control", "private, no-store");
        response.setHeader("pragma", "no-cache");
      }
      const row = await fileRowForActor(database, auth, privateMatch[1], credential);
      if (!row || row.version !== requestUrl.searchParams.get("v")) {
        writeNotFound(response);
        return true;
      }
      await sendFileHttpResponse(database, request, response, row, { access: admittedWithAccessKey ? "access-key" : "private" });
      return true;
    } catch (error: any) {
      if (admittedWithAccessKey || error?.sporadesAccessKeyFailure) {
        response.setHeader("cache-control", "no-store");
        response.setHeader("pragma", "no-cache");
      }
      if (error?.sporadesAuthDenialLogData) {
        emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
      } else if (error?.sporadesAccessKeyFailure) {
        emitAuthDeniedLog(database, { data: {
          requirement: "file-access-key",
          reason: error.sporadesAccessKeyReason ?? error.sporadesAccessKeyFailure,
          handler: { kind: "file", path: target.pathname },
          actor: { userId: null, provider: null, isAuthenticated: null, isGuest: null },
        } });
      }
      emitHttpFailureLog(database, request, error);
      writeEndpointError(response, error);
      return true;
    }
  }

  const publicMatch = target.pathname.match(/^\/__sporades\/files\/public\/([^/]+)$/);
  if (publicMatch && (request.method === "GET" || request.method === "HEAD")) {
    const publicRow = await database.adapter.selectPublicFileRow(publicMatch[1]);
    if (
      !publicRow ||
      publicRow.revokedAt ||
      publicRow.deletedAt ||
      (publicRow.expiresAt && Date.parse(publicRow.expiresAt) <= Date.now()) ||
      publicRow.publicVersion !== requestUrl.searchParams.get("v") ||
      publicRow.publicVersion !== publicRow.version
    ) {
      writeNotFound(response);
      return true;
    }
    await sendFileHttpResponse(database, request, response, publicRow, { access: "public" });
    return true;
  }

  return false;
}

export async function routeRuntimeHealth(database: any, request: { url: string | URL; method: string; headers: { [x: string]: any; }; }, response: any) {
  const target = requestTarget({ url: String(request.url), method: request.method });
  if (request.method === "GET" && target.pathname === "/__sporades/probe") {
    const nonce = request.headers["x-sporades-probe-nonce"] ?? new URL(String(request.url), "http://localhost").searchParams.get("nonce");
    if (typeof nonce !== "string" || !/^[a-f0-9]{16,64}$/.test(nonce)) { writeNotFound(response); return true; }
    response.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", pragma: "no-cache", vary: "X-Sporades-Probe-Nonce" });
    response.end(`sporades-application-probe-v1:${nonce}\n`);
    return true;
  }
  if (request.method !== "GET" || target.pathname !== "/__sporades/health/runtime") {
    return false;
  }

  const probe = request.headers["x-sporades-host-probe"];
  if (typeof probe !== "string" || probe.length === 0) {
    writeNotFound(response);
    return true;
  }
  if (!runtimeProbeMatches(probe, database.runtimeProbeToken)) {
    writeNotFound(response);
    return true;
  }

  const result = await createRuntimeHealthResult(database);
  writeJsonHttpResponse(response, result.ok ? 200 : 503, result);
  return true;
}

function runtimeProbeMatches(actualToken: string, expectedToken: unknown) {
  if (!/^[a-f0-9]{64}$/.test(actualToken) || typeof expectedToken !== "string" || !/^[a-f0-9]{64}$/.test(expectedToken)) return false;
  return process.getBuiltinModule("node:crypto").timingSafeEqual(Buffer.from(actualToken, "hex"), Buffer.from(expectedToken, "hex"));
}

async function createRuntimeHealthResult(database: any) {
  const checks = {
    sqlite: await checkRuntimeSqlite(database),
    fileStorage: await checkRuntimeFileStorage(database),
    fileInspection: await checkClamavRuntime(database),
  };
  const ready = checks.sqlite.ok && checks.fileStorage.ok && checks.fileInspection.ok;
  return {
    ok: ready,
    data: {
      runtime: { ready, publicOrigin: database.app?.publicOrigin, fileMaxSizeBytes: database.fileMaxSizeBytes, httpMaxBodyBytes: database.httpMaxBodyBytes,
        ...(database.runtimeDiagnostics?.payments ? { payments: database.runtimeDiagnostics.payments } : {}),
        ...(database.runtimeTelemetry ? { telemetry: database.runtimeTelemetry } : {}),
        ...(database.admissionPolicy ? { admissionPolicy: database.admissionPolicy.health() } : {}) },
      checks,
    },
    error: ready
      ? null
      : {
        message: "Sporades runtime is not ready.",
        hint: "Check Hosted Capsule logs and data volume permissions.",
      },
  };
}

export async function checkRuntimeSqlite(database: LooseRecord) {
  return await (database.adapter ?? database.adapter).checkHealth();
}




function writeJsonHttpResponse(response: any, status: number, result: any) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(`${JSON.stringify(result)}\n`);
}

function writeNotFound(response: { writeHead: (arg0: number, arg1: { "content-type": string; }) => void; end: (arg0: string) => void; }) {
  response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  response.end("Not found");
}

async function sendFileHttpResponse(database: LooseRecord, request: IncomingMessage, response: any, row: LooseRecord, options: { access: "public" | "private" | "access-key" }) {
  const accessKey = options.access === "access-key";
  const read = database.fileReadHook?.begin(request, row, options.access) ?? null;
  try {
    const target = { fileId: row.id, version: row.version };
    // Size and stream are both settled before any header is written, so missing bytes stay a 404.
    const { size, range, stream } = await traceRuntimeOperation("sporades.file.read", async () => {
      const { size } = await database.fileStorage.statFileVersion(target);
      const range = requestedFileRange(request, size);
      const stream = request.method === "HEAD" || range === "unsatisfiable"
        ? null
        : await database.fileStorage.openFileVersionStream({ ...target, ...(range ? { range } : {}) });
      return { size, range, stream };
    });
    if (range === "unsatisfiable") {
      response.writeHead(416, {
        "accept-ranges": "bytes",
        "content-range": `bytes */${size}`,
        "content-length": 0,
        "cache-control": "private, no-store",
        ...(accessKey ? { pragma: "no-cache" } : {}),
      });
      read?.promised(response, { status: 416, range: null, contentLength: 0 });
      response.end();
      return;
    }
    const status = range ? 206 : 200;
    const contentLength = range ? range.end - range.start + 1 : size;
    response.writeHead(status, {
      "content-type": contentTypeForFile(row.type),
      "content-length": contentLength,
      "accept-ranges": "bytes",
      ...(range ? { "content-range": `bytes ${range.start}-${range.end}/${size}` } : {}),
      "cache-control": accessKey ? "private, no-store" : "private, max-age=31536000, immutable",
      ...(accessKey ? { pragma: "no-cache" } : {}),
    });
    read?.promised(response, { status, range, contentLength });
    if (!stream) {
      response.end();
      return;
    }
    // `pipeline` owns the File stream: it propagates backpressure and destroys it on disconnect.
    const { pipeline } = await import("node:stream/promises");
    if (read) await pipeline(stream, read.count, response);
    else await pipeline(stream, response);
  } catch {
    if (!response.headersSent && !response.writableEnded) writeNotFound(response);
    else response.destroy?.();
  }
}

/**
 * The single RFC 9110 byte range to serve, `null` for the whole File, or `"unsatisfiable"`.
 * Range applies to GET only. Malformed and multi-range headers are ignored, as the RFC permits.
 * This route emits no ETag or Last-Modified, so no If-Range validator can match: send the whole File.
 */
function requestedFileRange(request: IncomingMessage, size: number): { start: number; end: number } | "unsatisfiable" | null {
  if (request.method !== "GET" || request.headers["if-range"] !== undefined) return null;
  const match = /^bytes=[ \t]*(\d*)-(\d*)[ \t]*$/i.exec(request.headers.range ?? "");
  if (!match || (match[1] === "" && match[2] === "")) return null;
  if (match[1] === "") {
    const suffixLength = Number(match[2]);
    if (suffixLength === 0) return "unsatisfiable";
    // An empty File satisfies any suffix, but Content-Range cannot describe zero bytes.
    return size === 0 ? null : { start: Math.max(0, size - suffixLength), end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] === "" ? Infinity : Number(match[2]);
  if (end < start) return null;
  return start >= size ? "unsatisfiable" : { start, end: Math.min(end, size - 1) };
}

export async function writeEndpointResult(database: LooseRecord, response: any, result: any, runtimeHeaders: LooseRecord = {}) {
  const attachment = consumeSealedEndpointFileAttachment(result);
  if (attachment) {
    await sendEndpointFileAttachmentResponse(database, response, attachment);
    return false;
  }
  if (result && typeof result === "object" && !Buffer.isBuffer(result) && "body" in result) {
    const status = result.status ?? 200;
    if (!Number.isInteger(status) || status < 100 || status > 599) {
      throw endpointResponseError();
    }
    if (
      result.headers !== undefined &&
      (result.headers === null || typeof result.headers !== "object" || Array.isArray(result.headers))
    ) {
      throw endpointResponseError();
    }
    const headers = mergeEndpointResponseHeaders(result.headers ?? {}, runtimeHeaders);
    const body = result.body ?? null;
    if (body !== null && typeof body === "object" && !Buffer.isBuffer(body)) {
      headers["content-type"] ??= "application/json; charset=utf-8";
      let payload;
      try {
        payload = JSON.stringify(body);
      } catch {
        throw endpointResponseError();
      }
      response.writeHead(status, headers);
      response.end(payload);
      return true;
    }
    headers["content-type"] ??= "text/plain; charset=utf-8";
    response.writeHead(status, headers);
    response.end(String(body ?? ""));
    return true;
  }

  response.writeHead(200, mergeEndpointResponseHeaders(
    { "content-type": "text/plain; charset=utf-8" },
    runtimeHeaders,
  ));
  response.end(String(result ?? ""));
  return true;
}

async function sendEndpointFileAttachmentResponse(database: LooseRecord, response: any, attachment: { fileId: string; version: string; filename: string }) {
  markGuardedAttachmentHttpResponse(response);
  try {
    // The handler's descriptor can be created before commit, but it is deliberately resolved only
    // here, after runEndpoint's transaction has committed. Re-read the current row so replacement
    // and deletion invalidate a stale descriptor rather than serving an adjacent version.
    const row = await database.adapter.selectFileById(attachment.fileId);
    if (!row || row.deletedAt !== null || row.status !== "uploaded" || String(row.version) !== attachment.version) {
      writeOpaqueAttachmentDenial(response);
      return;
    }
    const stream = await traceRuntimeOperation("sporades.file.stream", () => database.fileStorage.openFileVersionStream({ fileId: row.id, version: row.version }));
    response.removeHeader?.("access-control-allow-origin");
    response.removeHeader?.("access-control-allow-credentials");
    response.removeHeader?.("access-control-expose-headers");
    response.writeHead(200, {
      "content-type": "application/octet-stream",
      "content-disposition": attachmentContentDisposition(attachment.filename),
      "cache-control": "private, no-store",
      pragma: "no-cache",
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox",
      "cross-origin-resource-policy": "same-origin",
    });
    const { pipeline } = await import("node:stream/promises");
    await pipeline(stream, response);
  } catch {
    // A post-header client disconnect cannot be replaced by a second response. The File stream is
    // owned by pipeline, which destroys it on disconnect and propagates backpressure throughout.
    if (!response.headersSent && !response.writableEnded) writeOpaqueAttachmentDenial(response);
    else response.destroy?.();
  }
}

function writeOpaqueAttachmentDenial(response: any) {
  response.removeHeader?.("access-control-allow-origin");
  response.removeHeader?.("access-control-allow-credentials");
  response.removeHeader?.("access-control-expose-headers");
  response.writeHead(404, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "private, no-store",
    pragma: "no-cache",
    "x-content-type-options": "nosniff",
    "content-security-policy": "sandbox",
    "cross-origin-resource-policy": "same-origin",
  });
  response.end("Not found");
}

function mergeEndpointResponseHeaders(handlerHeaders: LooseRecord, runtimeHeaders: LooseRecord) {
  const headers = { ...handlerHeaders };
  const runtimeNames = new Set(Object.keys(runtimeHeaders).map((name) => name.toLowerCase()));
  for (const name of Object.keys(headers)) {
    if (runtimeNames.has(name.toLowerCase())) delete headers[name];
  }
  return { ...headers, ...runtimeHeaders };
}

export function writeEndpointError(response: any, error: any) {
  const headers: LooseRecord = { ...endpointErrorResponseHeaders(error), "content-type": "application/json; charset=utf-8" };
  if (error?.code === "UNAUTHENTICATED" && error?.sporadesAccessKeyFailure) {
    headers["www-authenticate"] = error?.sporadesAccessKeyFailure === "invalid" && error?.sporadesAccessKeyReason !== "missing"
      ? 'Bearer realm="sporades", error="invalid_token"'
      : 'Bearer realm="sporades"';
  }
  if (error?.sporadesAccessKeyFailure) {
    headers["cache-control"] = "no-store";
    headers.pragma = "no-cache";
  }
  if (String(response.getHeader?.("cache-control") ?? "").includes("no-store")) {
    headers["cache-control"] = response.getHeader("cache-control");
    headers.pragma = "no-cache";
  }
  const multipartDetails = safeMultipartLimitDetails(error);
  response.writeHead(endpointErrorStatus(error), headers);
  response.end(
    `${JSON.stringify({
      ok: false,
      data: null as any,
      error: {
        ...(error?.code ? { code: error.code } : {}),
        ...(multipartDetails ? { details: multipartDetails } : {}),
        message: isPayloadTooLargeError(error)
          ? error.message
          : error?.hint
          ? error.message
          : error?.sporadesEndpointResponse
            ? "Invalid endpoint response."
            : "Endpoint handler failed.",
        hint: error?.sporadesEndpointResponse
          ? "Return { status, headers, body } with a numeric status, plain object headers, and a serializable body."
          : isPayloadTooLargeError(error)
            ? error.hint
          : error?.hint
            ? error.hint
            : "Check the endpoint handler and retry the request.",
      },
    })}\n`,
  );
}

function safeMultipartLimitDetails(error: any) {
  if (error?.code !== "MULTIPART_LIMIT_EXCEEDED") return null;
  const details = error?.details;
  const kinds = new Set(["maxPartHeaderBytes", "maxFieldCount", "maxFieldBytes", "maxTotalFieldBytes", "maxFiles", "maxFileBytes", "fileMaxSizeBytes", "maxTotalFileBytes"]);
  if ((details?.partType !== "file" && details?.partType !== "field") || !kinds.has(details?.limitKind) || !Number.isInteger(details?.limit) || details.limit < 0) return null;
  return { partType: details.partType, limitKind: details.limitKind, limit: details.limit };
}

function endpointErrorStatus(error: any) {
  if (error?.code === "FILE_INGRESS_REFUSAL_FAILED") return 503;
  if (error?.code === "UNAUTHENTICATED") return 401;
  if (error?.code === "FORBIDDEN") return 403;
  if (error?.code === "RATE_LIMITED") return 429;
  if (isPayloadTooLargeError(error)) return 413;
  if (isClientRequestError(error)) return 400;
  return 500;
}

// Routes surface a small set of runtime-owned request errors through the same writer as Capsule
// handler failures. Keep their HTTP classification here, rather than teaching each route its own
// status-code special case.
function isClientRequestError(error: any) {
  return CLIENT_REQUEST_ERROR_CODES.has(error?.code);
}

function endpointResponseError() {
  const error: HelperError = new Error("Invalid endpoint response.");
  error.sporadesEndpointResponse = true;
  return error;
}
