# Files and Realtime Reference

File uploads and publication, App messages, and consented transient User Journey state.

[Back to the feature reference index](../guide/reference.md).

## File Uploads

Use the `files` API from `sporades/client` for browser `File` or `Blob` values:

```tsx
import { files } from "sporades/client";

const explicitPathFile = await files.upload(selectedFile, {
  path: "/photos/profile.jpg",
  onProgress(event) {
    console.log(event.loaded, event.total);
  },
});

const defaultBucketFile = await files.upload(selectedFile);
```

Sporades negotiates and transfers the upload bytes internally. Concurrent PUTs to
one upload URL have one transactional owner: losing attempts cannot write,
overwrite, or delete the committed File version. Failed writer cleanup finishes
before another attempt can acquire the upload.
The returned file metadata includes fields such as `id`, `name`, `type`, `size`,
`path`, and `version`. `path` is the absolute Capsule-scoped File path, not a
runtime URL, filesystem path, object key, or Object bucket location. Passing
`path: "/photos/profile.jpg"` chooses that absolute File path. Omitting `path`
uses the uploaded file name in the Default File bucket, falling back to the
logical `/default/upload` File path when no file name exists.
Uploaded bytes are private by default. Ownership and privacy come from runtime
File metadata and ACL behavior, not from the Default File bucket itself.

If you want to store the file information in a database table,
you must explicitly do so using a normal mutation:

```tsx
// Using existing 'recordPhoto' table
await recordPhoto.run({
  title,
  file,
});
```

Private reads use:

```tsx
const url = await files.url(file.id);
const blob = await files.download(file.path);
```

Private File Bearer authentication is disabled unless the Capsule explicitly
opts in with `files.accessKeys.read`:

```ts
export default capsule({
  name: "reports",
  accessKeys: { scopes: ["reports:read"] },
  files: {
    accessKeys: { read: { scopes: ["reports:read"] } },
  },
});
```

Omit `scopes` from `read: {}` when existing File ownership and File ACL rules
are the complete policy. If scopes are supplied, they must be non-empty,
unique, concrete entries from the Capsule's central `accessKeys.scopes`
vocabulary. Scope grants only narrow admission; they never replace ownership
or File ACL checks.

The private File route accepts either one `x-sporades-session-token` or one
`Authorization: Bearer ...` credential. Dual, malformed, expired, rotated, or
revoked credentials fail without falling back to the Session or Anonymous
actor. File ACL rules receive the same frozen `ctx.auth` and `ctx.credential`
provenance for either kind. Access-key downloads are `private, no-store`, and a
revocation affects the next admission without interrupting bytes whose
admission already completed.

### Endpoint attachment responses

An endpoint that has already authorized a download can return one exact File
version as an attachment without exposing a private File URL, File bytes,
storage path, object key, stream, or storage credentials to Capsule code:

```ts
endpoint({
  method: "GET",
  path: "/tickets/export",
  response: { fileAttachment: true },
}, async (ctx) => {
  const exportFile = await ctx.db.exports.where({ ticketId: ctx.request.query.ticket }).first();
  if (!exportFile) return { status: 404, body: "Not found" };
  return ctx.files.attachment(
    { id: exportFile.fileId, version: exportFile.fileVersion },
    { filename: "ticket-export.pdf" },
  );
});
```

The `response: { fileAttachment: true }` declaration is an explicit authority
boundary: it delegates attachment-response authorization to this trusted
endpoint's server code. Undeclared endpoints do not receive
`ctx.files.attachment`. This path deliberately does **not** apply ordinary File
ownership or `files.acl` rules, because external customer Grants and similar
application capabilities may not be Sporades Users. The handler must derive the
exact File from current domain authorization, retention, and safety state. Do
not accept an arbitrary request-supplied File ID and pass it through.

User-scoped `ctx.files.delete(fileReference)` is independent of attachment
authority and is available whether or not the endpoint declares
`response: { fileAttachment: true }`. It continues to require current-user
ownership or an explicit `files.acl.delete` decision.

`ctx.files.attachment()` creates an opaque, runtime-only endpoint result. It
accepts only the exact File `id` and `version` plus a presentation filename;
plain objects that resemble it are ordinary endpoint values and cannot cause a
File read. Each descriptor belongs to the single declared endpoint invocation
that minted it and is consumed once. Replaying it from a later request, another
endpoint, a middleware context, or an abandoned transaction attempt cannot
reach File lookup or storage. Sporades resolves the descriptor only after the
endpoint transaction
commits, rereads the current File row, and denies a deleted, replaced, missing,
or unreadable version with the same opaque no-store response. The result always
uses `application/octet-stream`, `Content-Disposition: attachment` with an
ASCII fallback and UTF-8 filename parameter, `nosniff`, `sandbox`, same-origin
resource policy, and private no-store caching. Presentation names are bounded
basenames; control characters, paths, traversal, bidirectional controls,
reserved device names, and overlong values become `download`.

File operations that identify an existing file accept a File reference: either
the stable File ID or the absolute File path. By default, the reference must
resolve to one live file owned by the current user. A Capsule may deliberately
extend normal File access with `files.acl` rules for `read`, `publicUrl`, and
`delete`; the File owner keeps its existing access in all cases.

File ACL rules receive stable File metadata plus the restricted ACL context.
They can use `ctx.acl.teams` with an explicit Team ID carried in the Capsule's
own File-policy model; they cannot access bytes, storage implementation,
mutable Team management, the normal database API, request data, or Privileged
server authority. A membership or active application-role change is evaluated
again for subsequent private URL requests, including a previously returned
private URL.

For portable File ACL rules, declare callbacks `async` and await ACL helper
results.

For example, a Capsule can share files whose paths carry an explicit Team ID:

```ts
export default capsule({
  name: "Team files",
  teams: { appRoles: ["editor", "reviewer"] },
  files: {
    acl: {
      read: async ({ file, ctx }) => await ctx.acl.teams.isMember(file.path.split("/")[2]),
      publicUrl: async ({ file, ctx }) => await ctx.acl.teams.isAdmin(file.path.split("/")[2]),
      delete: async ({ file, ctx }) => await ctx.acl.teams.hasAnyRole(file.path.split("/")[2], ["editor", "reviewer"]),
    },
  },
});
```

This is Capsule policy rather than automatic Team data partitioning: Files do
not gain Team IDs and Team membership alone grants no File access. Rules that
deny access receive the normal opaque File-not-found result.

Create public URLs explicitly:

```tsx
const publicUrl = await files.publicUrl(file.id, { ttlSeconds: 3600 });
const foreverUrl = await files.publicUrl(file.id, { noExpiry: true });
```

Revoke public URLs when they should no longer work:

```tsx
await files.revokePublicUrl(publicUrl.id);
```

Creating a public URL through a File ACL authorizes the creation only; it does
not transfer the File or its capability. The public URL is stored for the File
owner, so the owner can revoke it even when an ACL-approved Team collaborator
created it.

Delete uploaded files when the current user owns them, or when a declared File
ACL explicitly permits the deletion:

```tsx
await files.delete(file.id);
```

Trusted Capsule current-user handlers use the equivalent user-scoped operation
directly, including from queries, mutations, App messages, current-user Jobs,
and Custom endpoints:

```ts
mutations: {
  deleteFile: mutation(async (ctx, fileReference: string) => {
    const deletedFile = await ctx.files.delete(fileReference);
    return { id: deletedFile.id, path: deletedFile.path };
  }),
}
```

`ctx.files.delete(...)` resolves to the deleted File metadata. It uses the
frozen `ctx.auth` and `ctx.credential` snapshot admitted when the handler
context was created, so replacing either context property cannot change the
actor. That admitted actor must own the File or be allowed by the declared
`files.acl.delete` rule. Missing, ambiguous, deleted, and unauthorized
references fail with the same opaque File-not-found error; policy details and
File existence are not disclosed.

Scheduled Jobs receive a `PrivilegedContext` instead of a current-user context.
Their `ctx.files.delete(...)` is the explicitly privileged operation: it does
not apply ownership or `files.acl.delete`, and returns a structured result with
the deleted metadata at `result.data.file` when `result.ok` is true.

The user-scoped operation requires an actual Credential. Userless lifecycle
hooks cannot manufacture Session provenance for File ACL evaluation; use an
explicit audited `ctx.privileged.run(...)` when lifecycle maintenance must
delete a File.

For trusted userless maintenance, use
`privilegedCtx.files.delete(fileReference)` only inside an explicitly audited
`ctx.privileged.run(...)`. That operation can delete any exact live Capsule
File without current-user ownership or `files.acl.delete`, and returns the
deleted metadata at `result.data.file` when `result.ok` is true.

Deleting a file marks it deleted, removes the current stored bytes on a
best-effort basis, and revokes any active public URLs for that file. If you
stored the returned file metadata in one of your own tables, delete or update
that row separately with a normal mutation.

When server deletion runs inside a mutation, App message, or Custom endpoint,
metadata deletion and public-URL revocation join the handler transaction.
Stored-byte removal is deferred until commit, so a failed handler does not
restore live metadata after its bytes have already disappeared.

Replace file bytes while preserving the file ID:

```tsx
await files.upload(replacementFile, { replace: true, fileId: file.id });
```

Uploading new bytes to an existing live File path also replaces that file,
preserves its File ID, and creates a new File version. Deleting the file frees
the path; a later upload to the same path creates a new File ID.

Private and public file URLs are always Sporades HTTP routes such as
`/__sporades/files/private/<id>?v=<version>` and
`/__sporades/files/public/<id>?v=<version>`. They are not presigned MinIO, S3, or
filesystem URLs. The `v` parameter carries the File version for cache busting
after replacement. File metadata exposes the logical File path and File ID so
app tables and ACLs can store stable references; it must not expose filesystem
locations, object keys, Object buckets, MinIO connection details, or generated
runtime read URLs as storage locations.

### File read responses

Both File routes answer `GET` and `HEAD`. They stream from the configured storage,
so memory use does not grow with File size, and a client that disconnects ends
the storage read. `HEAD` returns the headers of the full `GET` without a body.
Access checks, expiry, revocation and version matching apply equally to every
method and range; a refused request is the same `404` with or without `Range`.

Responses carry `Accept-Ranges: bytes` and an exact `Content-Length`, which lets
browsers seek in audio and video:

| Request | Response |
| --- | --- |
| No `Range` | `200` with the whole File |
| `Range: bytes=0-99`, `bytes=100-` or `bytes=-100` | `206` with `Content-Range` and those bytes; an end past the File is shortened |
| A range that starts at or past the end, or `bytes=-0` | `416` with `Content-Range: bytes */<size>` |
| A malformed header, another unit, or several ranges | `200` with the whole File |
| Any `If-Range` | `200` with the whole File |

The routes send no `ETag` or `Last-Modified`. The `v` parameter already pins one
immutable File version, so ranges from the same URL always belong together.

Only passive media is served with its own `Content-Type`. Every other type,
including HTML, SVG, XML and PDF, is `application/octet-stream`:

| Kind | Types served |
| --- | --- |
| Text | `text/plain` |
| Images | `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `image/avif`, `image/bmp` |
| Audio | `audio/mpeg`, `audio/mp4`, `audio/aac`, `audio/ogg`, `audio/wav`, `audio/flac`, `audio/webm` |
| Video | `video/mp4`, `video/webm` |

Common aliases map to these: for example `audio/mp3` is served as `audio/mpeg`,
`audio/x-m4a` as `audio/mp4`, `audio/x-wav` as `audio/wav` and `audio/opus` as
`audio/ogg`. The type comes from the upload metadata, not from the bytes.

Uploads are still held in memory while they are received, up to
`files.maxSizeBytes`.

### Observing File reads

Declare `files.afterRead` to be told about each File read response after it ends:

```ts
const listened = new Map<string, number>();

export default capsule({
  name: "podcast",
  files: {
    afterRead: (event) => {
      if (event.request.method !== "GET" || !event.file.type.startsWith("audio/")) return;
      listened.set(event.file.id, (listened.get(event.file.id) ?? 0) + event.response.bytesSent);
    },
  },
});
```

The hook runs for every `200`, `206` and `416` from both File routes, for `GET`
and `HEAD`, whether the response completed or not. Filtering belongs in the hook.
A `404` reports nothing, so refused requests stay indistinguishable. Endpoint
attachment responses are not reported.

The event is frozen and JSON-safe:

| Field | Meaning |
| --- | --- |
| `file` | The metadata a File ACL rule receives, never bytes or storage paths |
| `access` | `public`, `private` (session) or `access-key` |
| `request.method`, `request.headers` | Lower-cased header names. Credential headers, such as `Authorization` and `Cookie`, and every `x-sporades-*` header are removed |
| `request.clientAddress` | The address authenticated by the Hosted proxy, otherwise absent |
| `response.status`, `response.range` | `range` is `{ start, end }`, inclusive, for a `206` and otherwise `null` |
| `response.contentLength` | The `Content-Length` sent. For `HEAD` it is the full size, although no body follows |
| `response.bytesSent` | Body bytes handed to the connection |
| `response.completed` | `false` when the client disconnected or the stream failed first |
| `startedAt`, `durationMs` | ISO start time and elapsed milliseconds |

`bytesSent` counts bytes that left the runtime, not bytes that were played.
Proxies and players buffer ahead, caches answer without reaching the runtime, and
one listener can make many overlapping range requests. Treat totals as estimates.

The remaining headers and `clientAddress` can still identify a person. Store only
what you need.

The context holds only `app`, `env`, `services` and `log`. It has no actor,
database, File or Privileged access. To persist totals, keep them in memory and
store them from a [Schedule](./jobs-and-schedules.md).

Delivery is best effort: at most once, in no guaranteed order, and not durable.
The response never waits for the hook, and shutdown does not wait for calls in
progress. A hook that throws or rejects is logged as `file.read_hook.failed` at
`warn`. At most 8 calls may be unsettled at once; further events are dropped, not
queued, and logged once as `file.read_hook.saturated` until every call has
settled. A call that never settles holds its place, so give outbound requests a
timeout. A declaration that is not a function stops startup with
`INVALID_FILE_READ_HOOK`.

## App Messages

Use app messages for ephemeral real-time events, such as typing indicators or
presence pings. Messages are sent to the client (or clients) over WebSocket.
Use queries and mutations for durable state.

There is no need to predefine or register message categories.

Declare a handler on the server:

```ts
import { capsule, message } from "sporades/server";

export default capsule({
  messages: {
    // hook the 'typing' category of messages from clients
    typing: message((ctx, data) => {
      const numClientsSentTo = ctx.messages.send({ type: "typing", data });
      return { ok: true, numClientsSentTo };
    }),
  },
});
```

`ctx.messages.send(...)` returns the number of connected clients the message was
sent to. Multiple browser tabs or devices for the same user are counted
separately.

Send and subscribe on the client:

```tsx
import { onMessage, sendMessage } from "sporades/client";

// send a message with 'typing' category to server
await sendMessage("typing", { roomId: "general", active: true });

// hook all incoming messgaes from server
const subscription = onMessage()
  .filter((message) => message.type === "typing") // filter on 'typing' category
  .subscribe((message) => {
    console.log(message.data);  // {ok: true, numClientSentTo: <numeric count>}
  });

subscription.unsubscribe();
```

Client-origin messages always run through declared server handlers.

## User Journey Tracker

The User journey tracker is opt-in, transient current state for answering “what
are consenting users doing now?” It is not analytics, an audit log, an App
message stream, a Capsule app table, or durable current-user preferences.

First declare the expandable Capsule-wide feature and its safe automatic
capture ceiling:

```ts
export default capsule({
  name: "support",
  journey: {
    enabled: true,
    ttlSeconds: 30,
    capture: { navigation: true, focus: true, interactions: true },
  },
});
```

All three capture sources default on when omitted. A page may narrow them in
`journey.enable({ capture: ... })`, including turning all three off for
manual-only use, but may not broaden the Capsule policy. Declaration permits
the feature; it does not publish anything. Reading or subscribing never enables
the caller.

```ts
import { journey } from "sporades/client";

const enabled = await journey.enable({ capture: { interactions: false } });
const saved = await journey.set({
  status: "reviewing-order",
  metadata: { section: "delivery" },
  ttlSeconds: 60,
});
const current = await journey.list();
const subscription = journey.subscribe((event) => {
  if (event.type === "snapshot") console.log(event.states);
  else console.log(event.type, event.state);
});
subscription.unsubscribe();
await journey.disable();
```

`journey.enable()` establishes page-runtime consent and returns the enabled
user and effective capture policy; it does not return a `sessionId` or create a
server session. With navigation capture active it immediately samples and
publishes the current page. `journey.set(...)` publishes a bounded semantic
status and optional JSON metadata, replacing rather than merging the current
record. `journey.disable()` clears consent and immediately removes the current
connection's live state. `journey.list()` returns all live records. A
subscription receives a snapshot first, then `added`, `updated`, and `removed`
events; removal includes the complete last state. Unsubscribe stops delivery.

Consent belongs to the page runtime, not a Journey session. An ordinary
transport reconnect automatically re-enables with the retained narrowed policy,
including restoration of the same page runtime from the browser Back/Forward
cache after fresh authentication confirms the consenting identity. Publications
wait for that connection's consent acknowledgement. If the connection closes
while waiting, the operation returns `TRANSPORT_CLOSED` and is not replayed. A
new transport connection always gets a new server-owned Journey session
on its first accepted publication. Explicit disablement, an authentication
transition, or page reload/replacement clears consent. Apps that want a durable
user choice may store that choice separately in current-user preferences and
call `journey.enable()` in each new page runtime.

Sessions are created lazily and only accepted manual or automatic publications
count as activity. A publication after the configured inactivity boundary also
starts a new session. Configure segmentation in `sporades.json`:

```json
{ "journey": { "sessionInactivityMinutes": 30 } }
```

The default is 30 minutes. Numeric values are rounded and clamped to 1–1,440
minutes; missing or malformed values fall back to 30. This session boundary is
independent of Journey state TTL. The public `sessionId` groups records; it is
not a bearer credential. Journey has no private resume credential, durable
capability registry, or retirement tombstone.

Automatic capture publishes `viewing` for navigation, `focused` or `away` for
focus/visibility changes, and the semantic status on the nearest annotated
interaction:

```html
<meta name="sporades-journey" content="checkout">
<button data-sporades-journey="confirming-order">Confirm</button>
```

Navigation captures only a normalized pathname—never origin, query, or raw
hash. Use the single semantic page-name meta override for sensitive or
identifier-rich routes. React, Preact, Vue, Svelte, SolidJS, Lit, and Inferno
consume the same framework-neutral Journey stream; route detection does not
belong to a framework adapter. Sporades uses a browser-level History/meta
observer, samples after a render frame, and installs idempotently across HMR or
client-runtime setup. Publish manually for locationless view changes.

`data-sporades-journey` contains one semantic status, not JSON. Delegated
capture handles annotated click and submit, including keyboard-triggered native
events, without preventing defaults. It uses `composedPath()` to find the
nearest annotated match once through nesting and open Shadow DOM. For closed
Shadow DOM, capture works when the host is annotated; internal nodes are
not inspectable. Other event types require manual publication. Use typed manual
updates for richer metadata. Raw clicks,
DOM content, form values, query strings, session replay, and arbitrary browser
telemetry are deliberately excluded.

Statuses and annotation values are at most 256 characters. Metadata is JSON-safe
and bounded to 8 KiB, depth 8, 64 object keys, and 64 array items; unsupported,
cyclic, non-finite, prototype-sensitive, or otherwise invalid values receive a
structured validation error. Keep even accepted metadata privacy-safe.

Journey state defaults to a Capsule-wide 30-second TTL. The declaration accepts
1–300 seconds, and manual updates may choose an override in the same range;
automatic signals use the Capsule default. The caller renews state by publishing.
Disconnect leaves the last state buffered only until its existing expiry, so a
late subscriber can still receive it. Expiry means derived `inactive`; it is not
a publishable status. Disablement and authentication transitions remove current
state immediately. Server replacement clears every buffered record and session;
a still-consenting page reconnects and publishes only fresh state under a new ID.
There is no permanent Journey state.

Records have the flat shape
`{ sessionId, userId, status, metadata, updatedAt, expiresAt }`. Lists and
snapshots are deterministically ordered by `(userId, sessionId)`; group them on
the client when presenting users. One user may have multiple live sessions,
just like multiple tabs, browsers, or devices.

Immediate `set` results and `list()` reflect accepted state. Realtime delivery
coalesces each session to its latest state over 100 milliseconds while
preserving coherent change order; intermediate states are not guaranteed.
Capacity is 32 live states per user and 1,000 live states per Capsule. Expired
records are pruned before admission, replacement remains allowed at capacity,
and a new over-capacity record receives a structured rejection without evicting
live state.

Every connected Capsule client receives Journey snapshots and changes in V1.
Publisher-selected record permissions do not exist; future shared-Team
receiver-side filtering is deferred. Publication, reads, and subscriptions are
client-only. Capsule server handlers and the Privileged server role cannot
impersonate user activity, and transient client claims must not become
authoritative server business-logic inputs.

## Trusted endpoint multipart ingress

A Custom endpoint should use trusted multipart ingress when an HTTP integration
must send files directly to an endpoint. Browser and first-party app uploads
should continue to use the normal `files.upload` flow. The endpoint declares
hard request limits and stable retry keys:

Endpoint `ctx.files.delete(fileReference)` remains available alongside
`claim`, `inspection`, `status`, and—when declared—`attachment`. Deletion is a
normal user-scoped File operation; it does not consume an ingress lease or
inherit multipart or attachment authority.

```ts
const upload = endpoint({
  method: "POST",
  path: "/attachments",
  body: { multipart: {
    maxFiles: 4,
    maxFileBytes: 10_000_000,
    maxTotalFileBytes: 20_000_000,
    maxFieldCount: 8,
    maxFieldBytes: 8_192,
    maxTotalFieldBytes: 32_768,
    allowedMimeTypes: ["image/png", "application/pdf"],
    allowedPathPrefixes: ["/attachments"],
    requestKeyHeader: "idempotency-key",
    partKeyHeader: "content-id",
    requireStablePartKeys: true,
  } },
}, requireAuth(async (ctx) => {
  const [lease] = ctx.request.multipart.files;
  return await ctx.files.claim(lease, { path: `/attachments/${lease.partId}` });
}));
```

Sporades admits the endpoint credential before reading any body bytes. It then
parses the stream within the declared file, field, header, part, and aggregate
limits. Fragmented multipart boundaries are supported; malformed or truncated
streams fail without publishing a partial lease. Completed parts appear only
as private, expiring leases in `ctx.request.multipart.files`. A lease has no
File URL, File row, or ACL visibility.

### Request-specific multipart admission

An actor-owned multipart endpoint may add `admit` to apply a bounded,
request-specific domain check after its Session or Access key is authenticated,
but before any multipart bytes are consumed. The callback receives the admitted
`auth` and credential provenance, immutable method/path/query/headers, and a
transactionally consistent read-only `db` view. It returns `{ allow: true }`, `{ allow: true, allowFiles: false }`, or
`{ allow: false }`; a denial, malformed result, throw, cancellation, or
timeout returns the same bounded rejection and does not invoke the handler,
stage a lease, or create a File. The decision must explicitly supply an own
`allow` data property; an optional `allowFiles` must also be a data property.
Accessors and additional own keys are rejected, including symbol or
non-enumerable keys.

```ts
const schema = { resources: table({ state: String() }) };
const defineEndpoint = endpointFor(schema);

capsule({ schema, endpoints: {
  upload: defineEndpoint({ method: "POST", path: "/upload", body: { multipart: {
    ...limits,
    admit: async ({ auth, request, db }) => ({
      allow: auth.isAuthenticated
        && request.query.resource !== undefined
        && (await db.resources.where("id", request.query.resource).get())?.state === "available",
    }),
  } } }, handler),
} });
```

Return `{ allow: true, allowFiles: false }` for an authenticated principal whose
trusted authorization permits fields only. Fields retain all declared bounds;
any file part (including an empty filename or empty content) is rejected with
`MULTIPART_ADMISSION_DENIED` when its headers are recognized, before file-body
buffering, lease creation, storage writes, or content inspection, in any part
order. Omitted, `undefined`, or `true` `allowFiles` preserves the declared upload
capabilities; it never widens endpoint limits. When set, the flag must be a
boolean supplied by trusted authorization, never a caller-provided file-count
or permission header.

Use `endpointFor(schema)` when an endpoint callback needs schema-aware database
typing, such as multipart admission. It binds the declared schema once; the
ordinary `endpoint(...)` form remains suitable for endpoints that do not need
that policy database view.

This is an early request filter, not durable authority: handlers must recheck
mutable domain conditions in their normal transaction before claiming a File.
The callback cannot add scopes, replace the actor claim authority, or be used
with Capsule-principal ingress admission. Omitting it preserves the existing
multipart lifecycle.
Both token and commonly emitted quoted `boundary` parameters are accepted;
Sporades validates RFC 2046 `bchars`, applies HTTP-token restrictions to the
unquoted form, and enforces the 70-character cap before reading the body.
Malformed quoting, invalid punctuation, and extra parameters are rejected.

Every numeric limit is required and validated when the Capsule starts and again
before request buffering. File counts and byte limits are positive finite
integers; field counts and byte limits are non-negative finite integers. String,
fractional, missing, `NaN`, and infinite values fail the declaration. The same
pre-buffer validation requires normalized absolute path-prefix arrays,
valid optional MIME-type arrays, syntactically valid request/part header names,
an optional boolean stable-key switch (omission remains `false`), and exactly one supported claim authority when
declared; unknown policy fields are rejected. A payload sequence that merely
begins `CRLF--boundary` remains payload unless the prefix
is followed by the required `CRLF` or closing `--` delimiter suffix.
Sporades classifies each part from its bounded headers before accumulating its
body, so text uses `maxFieldBytes` while files use `maxFileBytes`; a large file
allowance never expands the memory bound for a field. File streaming uses the
smaller of endpoint `maxFileBytes` and the Capsule-wide File size limit, so the
global limit aborts during streaming rather than after buffering. Field names are stored in
an own-property-safe map, including `constructor`, `toString`, and `__proto__`.

When a Custom endpoint rejects one of these limits, its public JSON error uses
code `MULTIPART_LIMIT_EXCEEDED` and may include exactly this allowlisted detail:
`{ partType: "file" | "field", limitKind, limit: integer }`. Supported
`limitKind` values are `maxPartHeaderBytes`, `maxFieldCount`, `maxFieldBytes`,
`maxTotalFieldBytes`, `maxFiles`, `maxFileBytes`, `fileMaxSizeBytes`, and
`maxTotalFileBytes`. `limit` is the effective non-negative integer bound that
was applied. Sporades omits malformed or non-allowlisted detail rather than
passing it through, and never includes filenames, field contents, credentials,
raw headers, or other request data in this object.

`partType` describes the classification used to enforce the bound, not the
sender's intent. For example, a missing closing quote in `filename="evidence.txt`
can leave a `text/plain` part classified as a field: a 92,000-byte body exceeds
a 64 KiB `maxFieldBytes` even when `maxFileBytes` allows 10 MiB. The endpoint
handler does not run for that refusal. These diagnostics do not relax multipart
syntax validation. Byte limit kinds report bytes; `maxFiles` and `maxFieldCount`
report counts. Check the [token-gated runtime health bounds](./operations-and-hosting.md#runtime-health-bounds)
to verify the running process's resolved `fileMaxSizeBytes` and `httpMaxBodyBytes`.

`requestKeyHeader` identifies the whole retry and `partKeyHeader` identifies a
part independently of multipart ordering. Use sender-provided, stable,
non-secret values. With `requireStablePartKeys`, missing or repeated part keys
are rejected. Reusing a key with different bytes, name, media type, or size is
an idempotency conflict rather than a new upload.
The durable identity is a versioned, length-framed digest of method, path,
authority, request key, and part key, so delimiter-bearing values cannot alias.
Existing pre-0.9.6 delimiter-framed receipts remain replayable only when their
stored tuple exactly matches; every newly staged receipt uses the framed digest.

### Required inspection evidence

Use a required inspection policy for an integration that accepts material from
outside its trust boundary and must not create an ordinary File until that
material has passed a security control. The policy is intentionally opt-in, so
existing trusted-ingress handlers retain their established behaviour:

```ts
const inspection = {
  policyRevision: "support-attachments-v1",
  maxVerdictAgeMs: 60 * 60 * 1000,
  requiredInspectors: ["content-policy-v1"],
};

endpoint({ method: "POST", path: "/attachments", body: {
  multipart: { ...limits, inspection },
}}, async (ctx) => ctx.files.claim(ctx.request.multipart.files[0], {
  path: `/attachments/${ctx.request.multipart.files[0].partId}`,
}));
```

`content-policy-v1` is runtime-owned. It accepts only JPEG, PNG, unencrypted
PDF, and strict UTF-8 text when filename extension, declared MIME type,
detected signature, and bounded parser checks agree. It rejects archives,
encrypted containers, SVG/HTML/XML, Office formats, executables, scripts,
empty/polyglot/ambiguous content, and malformed or oversized input. Endpoint
handlers cannot supply verdict-producing objects or receive lease bytes.
JPEG validation walks bounded segment and entropy structure through the exact
EOI, then decodes under the pinned `jpeg-js@0.4.4` resolution and memory caps.
PNG validation pre-bounds dimensions, pixels, and expected decoded storage,
checks chunk bounds/order, PLTE and contiguous-IDAT rules, IHDR constraints,
every CRC and exact IEND, then uses pinned `pngjs@7.0.0` to inflate and decode
the exact scanline/filter stream. PDF validation uses pinned maintained server-side
`pdfjs-dist@6.3.289` for bounded render/operator validation and `pdf-lib@1.17.1`
for a bounded, cycle-safe traversal of the parsed catalog, pages, annotations,
streams, arrays, and indirect object graph. It rejects encryption, action
semantics at any traversed location (including page additional actions,
JavaScript, URI, Launch, SubmitForm, and ImportData), and embedded files,
parses the initial revision body and terminal classic cross-reference table or
cross-reference stream, binds each `startxref` and `%%EOF` footer to that
section, and follows at most 256 strictly backward `/Prev` links. Cross-reference
and ordinary stream lengths may be direct bounded integers or indirect integer
objects resolved by exact object number and generation through that revision's
already validated effective cross-reference state; missing, cyclic, ambiguous,
wrong-type, or future-revision references fail closed. Encryption is detected
from each trailer or cross-reference-stream dictionary's structural `/Encrypt`
entry, so harmless matching bytes in comments, strings, names, or content do
not make an otherwise unencrypted PDF fail. Cross-reference tables bind every in-use subsection entry's object number, generation, and
offset to the referenced indirect object, bound `/Size`, admit normal free
entries, and accept out-of-order subsections only when their object identities
remain unique. In either representation generation numbers are limited to
0 through 65535, and object 0 must be the generation-65535 free entry.
Cross-reference streams require a real `/Type /XRef`, bounded `/Size`,
consistent `/W` and `/Index` ranges, exact raw or Flate-decoded records, and an
entry that identifies the stream itself. At every linked revision, the
effective cross-reference state is validated after applying that revision over
its predecessors. Compressed entries must resolve to an effective in-use
`/Type /ObjStm` with bounded `/N` and `/First`; its raw or Flate-decoded
object-number table must match every requested index. Effective free entries
must form one bounded, acyclic chain from object 0 back to the 0 sentinel,
never through an in-use or compressed entry. Flate is accepted as the direct
`/FlateDecode` name or the standard single-element `[/FlateDecode]` array;
unsupported or multiple filter chains fail closed. Hybrid tables must point
through one in-range `/XRefStm` to a genuine same-revision cross-reference
stream. Any intervening indirect objects must be indexed. Within either source,
duplicate object identities fail closed; where the two sources overlap, the
current classic entry has the standard lookup precedence over its supplemental
stream before `/Prev` is consulted. Ordinary streams cannot trigger parser fallback and pose as the
terminal revision. Each linked footer must belong to its referenced section,
while initial and intervening revision bytes must be bounded PDF comments or
indirect-object syntax rather than unclaimed payload. The last
linked `%%EOF`
must be terminal except for PDF whitespace and printable comment lines, so
valid incremental updates remain supported while forged terminal footers and
PDF polyglots are rejected. Validation also caps pages and enforces a short
inspection timeout. The production dependency
audit must remain clean when either parser is upgraded. Text is a
particularly conservative untrusted-evidence lane: strict UTF-8 is rejected
when it resembles markup, JavaScript, shell, or common script/source forms.
This includes generic XML and common JavaScript, Python, and shell source forms.
That deliberately creates false positives for support notes containing code;
such material needs an explicitly reviewed future evidence policy, never an
assumption that quoting makes an executable language harmless.
Strict-text inspection is capped at 1 MiB before UTF-8 decoding or JavaScript,
Python, and shell parsing. Sporades uses pinned production parsers on the complete
text without executing the upload. Before invoking either dependency, a
dependency-free, context-free iterative scan caps aggregate raw `()`, `[]`,
and `{}` nesting at 256. Every opener increases the depth and every closer
reduces it without trying to interpret matching, quotes, comments, templates,
escapes, or regular expressions. The limit is deliberately a conservative
resource-and-suspicion bound: excessively nested delimiters are rejected even
when they appear inside prose or quoted text, while shallow unmatched or
mismatched text remains eligible for normal syntax classification. This
ensures third-party tokenization never receives recursively deep raw structure.
Acorn's
subsequent flat token pass caps work at 100,000 tokens, 256 nested delimiters,
and 256 recursive-grammar tokens before the recursive parse. The grammar budget
covers prefix operators, contextual
`await`/`yield`, construction, arrows, conditionals, assignments, binary and
exponentiation operators, nested statement bodies, and labels. Acorn's other
recursive expression and statement paths enter through delimiters; member,
call, and comma-list continuations are iterative. Comments, regular-expression
bodies, and template raw text remain opaque tokenizer tokens rather than
grammar signals. The syntax tree is then walked under 100,000-node and
256-depth budgets. These independent bounds reject parser stack-exhaustion
inputs without depending only on diagnostic wording. Unknown parser failures
fail closed, while structurally ordinary syntax errors remain non-executable
prose. Programs containing calls, construction, dynamic or
static imports, assignments, declarations, control flow, or similar executable
semantics are rejected. This covers comments, parentheses, computed or optional
member access, and Unicode escapes around call-only programs such as
`alert("x")`; ordinary prose, including prose containing parentheses or quoted
call text, remains text when it is not a complete executable program.
Sporades also parses the complete text with pinned `@lezer/python`. An
iterative full-tree walk is capped at 100,000 nodes and 512 levels (the extra
levels account for Lezer wrapper nodes above the already-bounded 256 raw
delimiter levels). Error-free Python programs containing statements,
definitions, decorators, imports, assignments, calls, lambdas, comprehensions,
`async`/`await`, or `yield` are rejected. Trees containing a syntax-error node
remain eligible as malformed prose, so ordinary sentences and quoted or
incomplete code references are not broadly classified as Python. Unexpected
parser failures and any traversal-budget exhaustion fail closed.
Sporades then parses POSIX/Bash-like input with pinned `unbash@4.0.11`, whose
typed syntax tree and recovery errors are traversed iteratively under the same
100,000-node and 512-level caps. An error-free program containing a command,
assignment, pipeline, substitution, redirect, function, or control structure
is rejected. Syntax-error trees remain eligible as malformed prose only when
they contain neither a completed executable prefix nor an exact literal from
the pinned Bash command vocabulary. Because a bare prose phrase is also a
syntactically valid shell command, every candidate
evaluated by the shell classifier is parsed before either narrow plain-data
allowance is applied. Sentence-shaped prose remains eligible. Exactly one
literal, side-effect-free token may also be treated as data only when it is not
in Sporades' pinned GNU Bash 5.2 builtin and reserved-word vocabulary
(documented in [Bash Builtins](https://www.gnu.org/software/bash/manual/bash.html#Bash-Builtins)
and [Reserved Words](https://www.gnu.org/software/bash/manual/bash.html#Reserved-Words)),
is not a filesystem command path, and does not resolve to an executable through the
bounded current `PATH` search (at most 128 entries, with an empty entry meaning
the current directory). Quoting a token does not bypass those checks. This
classification can therefore depend on the runtime's bounded current `PATH`
and filesystem: a word that names executable code in that environment is a
script risk, while an otherwise identical non-command label can remain data.
This is intentionally conservative: ambiguous command-shaped text is rejected
rather than guessed safe. Unexpected parser failures and traversal-budget
exhaustion fail closed, and no uploaded program or shell is executed.

The `clamav` inspector is runtime-owned and communicates only with clamd's
fixed Unix-domain socket inside the Capsule container. There is no TCP,
hostname, IP, path-scan, or caller-configurable destination surface. Sporades
sends the exact lease bytes with bounded INSTREAM chunks and a zero terminator;
customer bytes never leave the deployment. A Capsule declaring `clamav`
starts the managed daemon during runtime initialization and is not healthy
until fresh signatures and a bounded `PING` over that socket succeed. Runtime
health repeats that socket probe, degrades immediately when clamd or the
signature updater exits or signals, and never marks a terminated child healthy
again. A transient probe or reload mismatch can recover only while the same
children remain live and again report a current loaded database. The private
health route requires `x-sporades-host-probe` to exactly match the configured,
valid 64-hex `runtimeProbeToken` on every probe, regardless of whether the
Capsule declares ClamAV. Missing, malformed, or forged credentials receive an
opaque `404`. Dev reuses its private session inspection credential; local
Containers receive a fresh credential, and Hosted Capsules receive the
credential stored in their protected Host registry and Caddy route. It is not
reported in CLI output or logs. ClamAV affects the `fileInspection` readiness
check, not authentication: Capsules that omit it do not start clamd and retain
legacy startup behaviour.

The Base image includes ClamAV, which increases image size, while enabling it
also costs daemon startup time and RAM. `freshclam` is the only intended
network egress and downloads public signature updates, never customer data.
Signatures are current for 26 hours after their build time: ClamAV publishes
one daily signature roughly every 24 hours and advertises it some time after
it is built, so the extra two hours cover that publication latency plus a
refresh retry. Every managed startup forces a one-shot `freshclam` refresh
before this freshness gate is evaluated, retrying a failed or stale refresh
after 5 and 15 seconds within the startup window; clamd starts only once
current signatures are on disk. After that, the runtime owns the refresh
schedule itself rather than running `freshclam --daemon`: it runs a bounded
one-shot `freshclam` every hour, and again as soon as the current signature
leaves the gate, re-verifies the result against the same gate,
and asks clamd to reload (`zRELOAD`) when the on-disk version differs from the
loaded one. A failed refresh, or signatures still stale after a refresh, is
retried after 15 minutes and logged as a `warn`
`file.inspection.signature-refresh-failed` platform event, so a newly
published signature is picked up within minutes; stale signatures keep
inspection failing closed until then. Health supervises clamd only, because each refresh
is expected to exit. If signatures are still stale after the startup
refreshes, the Capsule starts degraded rather than failing: clamd is not
started, every inspection-required upload fails closed, runtime health reports
`fileInspection` as not ready, and a `warn` event with code
`CLAMAV_STARTUP_DEGRADED` is logged. Because Hosted push verification requires
ready file inspection, a degraded runtime never passes verification of a new
release; it only keeps an already-accepted Capsule serving other routes after a
restart. The 15-minute refresh starts clamd as soon as current signatures
arrive, without a restart. A clamd that exits after startup latches health
unavailable until the next refresh, which logs `CLAMAV_DAEMON_EXITED` and
starts a replacement once signatures are current. Shutdown cancels
the schedule, stops any running refresh and clamd after `SIGTERM`, and uses a
bounded `SIGKILL` fallback, including partial-startup failure paths. Managed and Dev startup share one absolute
120-second readiness window: database verification, socket probes, and retry
delays are each capped by the time still remaining, so repeated slow probes
cannot multiply that window. `SIGTERM` and the bounded `SIGKILL` fallback share
one absolute shutdown deadline; exit or close evidence is required before an
owned child is cleared. A process error marks health unavailable but is not
itself proof that the child exited. If a child is still live at the deadline,
cleanup fails visibly and retains the owned child reference for a later
shutdown or rollback retry.
Signatures older than 26 hours, missing databases, daemon/socket failure,
timeouts, malformed or oversized replies, scan limits, infection, and every
other inconclusive outcome fail closed. Operators should monitor runtime
health and signature-update logs, budget memory for clamd, and keep the data
volume writable for `/app/data/clamav`. The image configuration uses only a
private socket and caps stream/file/aggregate scan size, recursion, files,
queue depth, and scan time.
Local Container sessions invoke clamd and freshclam as the same host UID/GID
selected for the Capsule; neither configuration switches to the image's
fallback `sporades` identity. The data bind mount and private `/tmp` socket are
therefore owned and accessible by that invoking identity without widening the
socket mode. Hosted Capsules retain the image's non-root `10001:10001` default.
For a normal Dev session that declares `clamav`, Sporades automatically starts
one task-scoped sidecar from the exact current Base image. The sidecar runs as
the invoking host UID/GID, persists official signatures beneath
`.sporades/clamav`, and exposes only a unique host-owned Unix socket. The socket
uses the configured temporary directory unless its full UTF-8 path exceeds the
platform's Unix-socket limit (107 bytes on Linux, 103 on macOS). In that case,
Sporades creates a private, unique directory under `/tmp` for this socket only;
other runtime temporary files keep their configured location. Both shutdown and
failed startup remove the task-owned socket directory. On Docker
Desktop, a task-owned local proxy bridges that socket to the exact named
container's private clamd Unix socket; this avoids bind-mounted socket mode
changes that the virtual filesystem cannot safely preserve. It publishes no
port: customer bytes cross only the two Unix-socket endpoints and the exact
container process bridge, while the container's network access is used solely
by `freshclam` for public signatures. Hot runtime replacement reuses the same
session-owned sidecar and signature data. The first sidecar attachment is part
of the candidate transaction: if image preparation or startup fails, Sporades
closes the candidate database, removes that exact new sidecar and socket, keeps
the prior runtime active, and permits a later rebuild to retry. Cleanup failures
are aggregated rather than hiding the original startup error. Dev shutdown,
signals, failed startup, and a failed first clamav-requiring rebuild remove
only that exact labelled container and temporary socket directory;
another Dev session is never selected by prefix or global process cleanup.
Capsules that do not declare `clamav` start no sidecar and retain the legacy Dev
path. Docker must therefore be available when a Dev Capsule explicitly requires
malware inspection.
Freshness is derived from ClamAV `sigtool --info` verification of the signed
database and its embedded build timestamp, never its filesystem modification
time. Runtime health and every scan also require clamd's bounded `VERSION`
reply to match that authenticated database version. Copying or touching an old
database cannot make it current. Multipart ingress captures one authenticated,
currently loaded scanner identity when request staging begins, so an ordinary
freshclam file-publication window cannot make a healthy later part report a
spurious unavailable signature. Each clean scan still checks both clamd's
current `VERSION` and that captured signature's 26-hour freshness when its
verdict is recorded. A reload, socket/version loss, or signature that ages out
while a slow request body is arriving makes a clean verdict inconclusive and
unclaimable; the next request re-establishes readiness without an app restart.
An already returned `FOUND` remains rejected even if that post-scan check
changes or disappears, but its signature version is withheld as unavailable
rather than falsely attributing the result to the old or new database. This is
deliberately fail-closed and does not retry uploaded bytes: operators should
expect a brief rejection window during a real reload or stale-signature event,
then investigate health and updater logs until a new request becomes clean.
Replacing the database with an unsigned current-looking header cannot make it
current. The runtime also enforces the exact 10 MB scanner cap
before opening the socket or writing any frame.
Production malware-scanner transport is deliberately a runtime-owned
integration rather than an endpoint-handler callback: no endpoint handler,
Capsule policy, caller, or lease API receives the staged bytes. This prevents a
convenient inspection hook from becoming a second File-download capability. An
isolated scanner adapter
must impose its own destination allow-list, byte cap, timeout, response cap,
and fail-closed handling before a Capsule may use it.
ClamAV's [INSTREAM protocol](https://docs.clamav.net/manual/Usage/ClamdProtocol.html)
sends the content over clamd's socket and is bounded by clamd's
`StreamMaxLength`; ClamAV documents that a TCP clamd socket is unauthenticated
and unencrypted, so it must remain on an isolated trusted network rather than
be exposed to callers. Operators must also keep signatures current with
[freshclam](https://docs.clamav.net/manual/Usage/SignatureManagement.html).

When inspection is required, Sporades seals bounded verdict metadata into the
private receipt: inspector name and outcome, lease identity, observed byte
size, SHA-256 digest, policy revision, and inspection time. `claim()` succeeds
only if every declared inspector has a current `clean` verdict matching that
exact receipt and policy revision. Missing, stale, malformed, mismatched,
infected, or inconclusive evidence returns `INGRESS_INSPECTION_REQUIRED` before
creating a File row. Changing the policy revision deliberately invalidates old
evidence. This reduces the risk of a stale or substituted scan result being
reused, but it is not a content-safety guarantee: operators still need a
maintained scanner, constrained storage, forced-download delivery, and no
automatic rendering or execution of uploaded material.

By default, the authenticated human or Access-key service User is the actor and
File owner. A scoped service User remains a normal non-session actor; do not
create login-capable bot accounts merely to receive a file. For integrations
whose external principal is admitted by Capsule code, declare the sole claim
authority and a bounded pre-body admission function:

```ts
const definition = capsule({
  files: {
    ingress: {
      principalNamespaces: ["application"],
      admit: async (ctx, request) => {
        const app = await ctx.db.integrations.where({ token: request.headers["x-app-token"] }).first();
        return app
          ? { allow: true, principal: { namespace: "application", key: app.id } }
          : { allow: false };
      },
    },
    acl: {
      read: ({ ctx, file }) => canReadAttachment(ctx, file),
      delete: ({ ctx, file }) => canDeleteAttachment(ctx, file),
    },
  },
  endpoints: {
    upload: endpoint({
      method: "POST",
      path: "/integration-upload",
      body: { multipart: { ...limits, claimAuthorities: ["capsule-principal"] } },
    }, async (ctx) => ctx.files.claim(ctx.request.multipart.files[0], {
      path: "/attachments/integration.pdf",
      authority: { kind: "capsule-principal", ...ctx.ingress.principal },
    })),
  },
});
```

The namespace must be declared, the principal key is bounded, and only its
digest is persisted. Capsule-principal ingress requires explicit
`files.acl.read` and `files.acl.delete` rules because its deterministic runtime
owner is reserved, cannot authenticate, cannot hold an Access key or Session,
and must never gain implicit human-owner access. Anonymous, cross-user,
cross-principal, and cross-Capsule claims all fail opaquely with
`INGRESS_AUTHORITY_DENIED`; callers cannot use the error to discover whether a
lease exists. Completed retries enforce the same authority.

Capsule-level `files.ingress.admit` can return
`{ allow: true, principal, allowFiles: false }` to admit bounded fields while
prohibiting file parts for an Application credential. This permission reaches
the same header-time enforcement as actor admission: empty files and files in
any part order are rejected before staging or inspection. When parsing ends
before the complete HTTP request body arrives, the runtime sends its response
and closes the connection rather than waiting for the unread body. It requires no
Sporades User Session or Access key. Omitted, `undefined`, or `true` preserves
the endpoint's declared upload capabilities; no value widens those limits.
Admission must return own data properties with no extra own keys; malformed
permissions fail closed before consuming the body. Validate the Application
credential and derive this flag from trusted authorization, never a claimed
file count or permission header. The principal remains unchanged for claims,
retries, and isolation, and handlers must still recheck mutable authorization
inside their transaction before claiming files or writing domain records.

A rejected Capsule-principal admission returns an opaque `401` before consuming
request bytes, with `Cache-Control: no-store` and `Pragma: no-cache`.

#### Durable refusal Jobs before reading bytes

A trusted `files.ingress.admit` callback may deny a Capsule-principal request
and request one declared ordinary Job:

```ts
return {
  allow: false,
  refusalJob: {
    name: "recordRefusal",
    payload: { applicationId: application.id, reason: "intake-disabled" },
    idempotencyKey: `application:${application.id}:intake-disabled:${policyRevision}`,
  },
};
```

Resolve the credential, Application and processing authority on the server before
returning refusal evidence. Use a stable server-resolved observation key; never
copy a request idempotency key, credential, arbitrary header or request body into
it or the payload. Failed authentication normally returns just `{ allow: false }`.
Admission still exposes only expiring read-only app data, Server env, the request
head and the Capsule rate limiter. It cannot write or enqueue directly.

The runtime snapshots strict JSON without invoking accessors or `toJSON`, closes
the admission read capability and transaction, then opens a separate write
transaction for a userless Privileged Job and its bounded audit metadata. It
commits before returning the same opaque `401`, `Cache-Control: no-store` and
`Pragma: no-cache` denial. No multipart iterator, staging, scanner, File claim or
endpoint handler runs. Ordinary actor multipart admission cannot request a
refusal Job. Admission has a five-second budget and request aborts revoke its
read capability even when a callback ignores cancellation.

`FileIngressRefusalJob` requires exactly `name`, `payload` and `idempotencyKey`.
The name must identify a declared non-reserved Job and match
`[a-zA-Z][a-zA-Z0-9_-]{0,127}`. Payloads are strict JSON up to 4096 UTF-8 bytes;
keys are nonempty, at most 256 UTF-8 bytes and contain no control characters.
The complete decision is bounded to 8192 serialized UTF-8 bytes, 1024 visited
values and 16 nesting levels. Arrays must be dense; custom prototypes,
non-finite numbers, functions, symbols, accessors and cycles are refused. The
optional decision fields `allowFiles` and `refusalJob` may be explicitly
`undefined`, which is treated as omission; payload values must remain JSON.

The persisted key is a runtime-namespaced SHA-256 digest of method, exact endpoint
path, Job name and server-provided observation key. The request's caller-supplied
idempotency key has no role. Repeated refusals with the same identity retain the
first Job and payload, including after completion and restart. Jobs execute as
the Privileged server role, with the existing queue's retry, cancellation and
**at-least-once** delivery semantics. Handlers must make observations and any
owner notifications duplicate-safe; a Job is not an exactly-once notification.
This enqueue uses the ordinary default retry policy (one attempt); further
notification delivery can use the Capsule's existing Job/outbox workflow.
Do not depend on raw refusal payloads being present in inspection or logs.

Malformed decisions/evidence (including reserved Job names) deny with opaque
`401` and enqueue nothing. An unknown Job or enqueue/commit failure returns opaque `503`
`FILE_INGRESS_REFUSAL_FAILED`, always no-store: it never admits the upload or
claims successful recording. An abort before the refusal commit check rolls back
the Job; an abort during or after commit may leave durable work, which remains
queue-owned and replay-safe. No HTTP denial acknowledges delivery of a Job.
SQLite, PostgreSQL and libSQL use their existing transaction/Job adapters; no
resource-transaction capability is added to libSQL by this API.

#### Charging a signed resource before staging

`FileIngressAdmissionContext` also exposes synchronous
`ctx.rateLimit(key, { limit, windowMs })`, backed by the **same Capsule root
limiter** as ordinary handlers. Validate signed-resource authority before
charging its budget. For example, replace the admission callback above with:

```ts
admit: async (ctx, request) => {
  const resource = await verifySignedUploadResource(ctx.db, ctx.env, request);
  if (!resource) return { allow: false };
  const budget = ctx.rateLimit(`upload:${resource.id}`, {
    limit: 5,
    windowMs: 60_000,
  });
  if (!budget.ok) return { allow: false };
  return {
    allow: true,
    principal: { namespace: "application", key: resource.id },
  };
},
```

`verifySignedUploadResource` is Capsule-owned: verify the signature, expiry,
upload purpose, exact resource binding and current upload authorization before
returning the authorized resource. Derive the budget key from that verified
resource, never from an unchecked resource ID or forwarding header. An invalid
link must not spend another resource's budget. Budget exhaustion returns the
same bounded opaque `401` denial above before any body read, staging bytes or
receipt creation; no limiter details are sent to the caller.

The endpoint handler rechecks mutable resource authorization in its transaction
before claiming, using `ctx.ingress.principal.key` to identify the resource.
It **must not charge this upload again**: admission has already charged the
attempt. In particular, moving an application's existing handler charge into
admission is application work; declaring ingress does not move it automatically.

The limiter method and retained aliases work only while the admission callback
is active and its signal has not aborted. It grants no database writes, raw
adapter or additional identity authority. Each call uses the existing
[key and options validation, process-local fixed windows and bounded bucket
table](./server-runtime.md#capsule-rate-limits). Each valid-authority HTTP retry
spends another attempt, including completed receipt replays. SQL rollback,
callback failure and cancellation never refund a spent attempt; receipts do not
deduplicate limiter calls. Windows expire normally and process restart resets
capacity. Ordinary lease retention, claim rollback and expiry cleanup continue
to apply if an admitted attempt later fails.

Trusted server code claims a lease inside the endpoint transaction with an
application-chosen absolute path:

```ts
const file = await ctx.files.claim(lease, { path: `/attachments/${id}/source` });
```

Without inspection, trusted handlers may continue to override the stored File
`name` and `type` at claim. When inspection is required, verdict evidence is
bound to the staged bytes, filename, and MIME type: a claim may omit or repeat
the inspected descriptor but cannot relabel it afterward. Use the File `path`
for the Capsule's application-specific destination.

The staged bytes must exist before the receipt is completed. The File row,
receipt completion, bucket, application writes, and one runtime-private audit
intent then commit together. The intent drains after commit, at startup, and
through a bounded single-flight clock retry to `file.ingress.completed`.
Delivery is **at least once**, not exactly once: JSONL append and private
acknowledgement cannot share an atomic commit, so a process stop after append
and before acknowledgement can repeat an event during recovery. Every event
contains only `{ schema: "v1", outcome: "claimed", deliveryId }`; `deliveryId`
is a stable opaque digest, never a request key, lease, File ID, principal,
filename, or credential. Consumers must deduplicate by `deliveryId`. Logger
failure leaves the intent pending without altering committed application state.
An acknowledgement failure after a successful append returns that exact
token-fenced intent to pending for the live retry; if that release also fails,
Sporades emits the safe `INGRESS_AUDIT_ACK_RELEASE_FAILED` platform warning and
startup recovery repairs the abandoned delivery lease. A transient startup
recovery failure emits `INGRESS_AUDIT_RECOVERY_FAILED` and remains a bounded
live-maintenance retry until recovery succeeds; once clear, ordinary timer
ticks do not rescan interrupted delivery rows.
Delivered intents remain inspectable for 24 hours and are then pruned
oldest-first in batches of 50; pending and in-progress intents are never
pruned, and completed File retries do not create a new intent. Retention has
its own durable maintenance deadline: removing the final multipart endpoint
and File-storage configuration stops unrelated scanner and sweep resources,
but the replacement runtime still sleeps until the oldest delivered intent is
due, prunes a bounded batch, and disarms the wake when the outbox is empty. A
staging receipt becomes claimable only through a key, lease, state, and expiry
compare-and-set after its object write. If expiry cleanup wins that race,
Sporades compensates the exact newly written object and never revives the row;
a concurrently completed receipt is preserved.
A replacement Capsule discovers unclaimed leases, undelivered audit intents,
and delivered intents awaiting retention expiry
from durable storage before activation. Their cleanup and delivery timers stay
live even if that release removed its last multipart endpoint and relied on the
implicit local File-storage configuration. Audit retention uses its independent
deadline rather than keeping the one-second delivery retry or ingress sweeper
alive. A Capsule with no multipart declaration and no such retained work
remains maintenance-free; completed receipts alone do not arm the timers.
A lost response can replay the completed File even after the original lease
expiry; expired unclaimed leases cannot be claimed. Local filesystem and
MinIO-backed storage use identical policy, admission, lease, claim, ACL,
idempotency, expiry, and cleanup semantics. This server-only surface never
exposes filesystem paths, object keys, buckets, or storage credentials.
An identical concurrent retry waits for the durable staging winner until its
bounded lease deadline (at most ten minutes), rather than using a short fixed
poll count. Winner failure or lease expiry ends the wait. `status()`
returns `leased` only for a currently claimable lease; expired, staging, sweeping,
and failed/nonclaimable receipts return `failed` with an explicit `retryable` flag.

Operationally, Capsule startup automatically runs a bounded, deterministic
cleanup batch for expired unclaimed receipts. It deletes only staged bytes and
never deletes a committed File. Interrupted cleanup state remains durable and
is retried on a later startup; completed receipts remain replayable. There is no
public manual ingress-sweeper API. Monitor the stable platform cleanup warning,
but do not log authorization headers, principal keys, idempotency keys that
contain secrets, or storage connection details.

## Upload policy and MIME validation

`capsule({ files: { acl: { upload: (ctx, meta) => boolean } } })` adds an opt-in
policy for SDK upload negotiation, including replacement. `ctx` is the constrained
`FileAclContext`, with frozen Auth/Credential snapshots and read-only ACL helpers;
it has no database, request, mutable Teams, or Privileged capability. `meta` is a
frozen `{ sizeBytes, mimeType, name }` object. MIME is normalized to lowercase
without parameters; name is the normalized display filename that will be stored.
When the name is omitted, it is derived from the validated, normalized File path,
including an inherited replacement path. Denial creates no bucket or pending
upload and leaves an existing File unchanged. The default is
allow. With a hook, only `true` admits the upload, and the received byte count
must match the declared `sizeBytes`. Synchronous errors and rejected Promises
deny opaquely. The hook does not replace multipart endpoint admission.

`files.allowedMimeTypes` in `sporades.json` applies to SDK upload/replacement and
multipart file ingress. It is an array of exact lowercase MIME types, without
wildcards or parameters. Omission keeps the existing unrestricted MIME behavior;
`[]` denies every upload. Invalid configuration fails with `INVALID_FILE_CONFIG`.
Declared types are checked before SDK upload URL creation. Actual bytes are
checked before publication: PNG, JPEG, GIF, BMP, WebP, AVIF (primary AVIF brand),
PDF, ZIP and gzip must match their signatures; `text/plain` must be UTF-8 without
binary control characters or a recognized binary signature. Other MIME types
are checked against the allowlist by declaration only. These are signature
checks, not full format validation, executable-content filtering, or malware
scanning. Continue to use multipart content inspection where that is required.
Existing Files remain readable and are not reclassified by enabling the policy.

SDK negotiation/PUT failures use the existing error envelope with a `code`.
`files.upload()` rejects with an Error carrying the same `code` and `hint`;
the original envelope is retained at `error.error` for compatibility. Import
`FileUploadErrorCode` and `FileUploadError` from `sporades/client` when handling
these policy failures:


| Code | Meaning |
| --- | --- |
| `FILE_UPLOAD_DENIED` | The upload hook denied or threw. |
| `FILE_UPLOAD_SIZE_MISMATCH` | PUT size differs from metadata admitted by the hook. |
| `FILE_MIME_TYPE_NOT_ALLOWED` | The declared MIME type is outside the configured list. |
| `FILE_MIME_TYPE_MISMATCH` | A supported byte check failed. |

## Orphaned-file sweep

Only an active Privileged server callback, including a schedule-owned Job, has
`files.list({ createdBefore?, cursor? })`.
It returns `PrivilegedResult<{ files, cursor }>`: at most 100 live, uploaded,
non-deleted Files ordered by `createdAt` ascending, then ID ascending. Each entry
contains ordinary File metadata plus `ownerId`, `createdAt`, and `updatedAt`.
Pending uploads and unclaimed ingress leases are excluded. `createdBefore`
accepts a Date or date string and is exclusive. Use ISO UTC strings for durable
Job payloads. An opaque cursor retains the cutoff; pass it unchanged to advance,
even after deleting a page's candidates. `cursor: null` ends iteration. Invalid
options or a changed cutoff return `INVALID_FILE_LIST_OPTIONS`. A retained API
reference loses authority when the privileged callback ends.

This pattern supplies an app-owned `isReferenced(fileId)` predicate. Integrate
it with the Capsule's actual schema and every place a File may be referenced:

```ts
import { capsule, job, schedule } from "sporades/server";

export default capsule({
  name: "documents",
  jobs: {
    sweepFiles: job(async (ctx) => {
      // Keep a grace period for uploads that have not yet been attached.
      const createdBefore = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      // Schedules enqueue with Privileged server role. Reject user-owned runs.
      const files = ctx.files;
      if (!("list" in files)) throw new Error("This Job requires Privileged server role.");
      // Example schema: documents.fileId stores a File ID.
      const isReferenced = async (fileId: string) =>
        (await ctx.db.documents.where("fileId", fileId).get()) !== null;
      let cursor: string | null = null;
      let deleted = 0;
      do {
        const page = await files.list({ createdBefore, cursor });
        if (!page.ok) throw new Error(page.error.message);
        for (const file of page.data.files) {
          if (await isReferenced(file.id)) continue;
          const result = await files.delete(file.id);
          if (!result.ok) throw new Error(result.error.message);
          deleted++;
        }
        cursor = page.data.cursor;
      } while (cursor);
      return { deleted };
    }),
  },
  schedules: {
    nightlyFileSweep: schedule({
      expression: "0 3 * * *", timezone: "UTC", job: "sweepFiles",
      payload: {}, missedRun: "latest",
    }),
  },
});
```

Declare the referenced `documents` table in the real Capsule. The application
must coordinate File attachment/replacement and sweeping so a new reference
cannot appear between the predicate and deletion; a grace period alone does
not provide that guarantee. Listing is not a snapshot, deletion does not check
app references, and retries may observe files another run already removed.
Choose a bounded batch/time budget for large stores and persist the cutoff and
cursor between Jobs if needed. File deletion revokes public URLs and removes
stored bytes through the existing runtime path; byte removal remains best effort.
Start with a dry run and audit candidate counts before enabling deletion.
