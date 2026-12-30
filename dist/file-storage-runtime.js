// The Capsule runtime's file and object storage domain: the two storage engines and the S3
// signature that reaches one of them, the upload lifecycle behind `files.upload()`, the private and
// public File URLs, and the File metadata table the whole of it is bookkept in. Batch 6 of the
// migration ADR-0041 records. Apart from the eight `nodeCryptoModule.` prefixes explained below,
// every body here is byte-identical to the one that stood in `server-runtime-source.ts`.
//
// **The domain is 51 declarations and one type alias, and that was established by closing the
// reference graph rather than by matching names.** The ticket estimated ~54 from a name sweep, and
// the sweep is wrong in both directions at once: three of the functions it would collect are not
// this domain's, and two of this domain's do not appear under any file-shaped name.
//
// Three that a name sweep collects and that are *not* here, each identified by having no in-domain
// caller at all:
//
//   - `runSchemaExecIgnoringDuplicateColumn` and `isDuplicateColumnError` sit in the middle of the
//     file region and no file function calls either. The only caller is `sqliteDatabaseDialect`'s
//     `addMissingColumn`, so they are the dialect's and travel with the adapters in batch 9.
//   - `chainSchemaOperation` is the same shape: declared between two file helpers, called only by
//     `createLogIndexTables` and `backfillLogIndexSequences`. It belongs to the log index.
//
// Layout is not membership, which is the transferable half of this: all three were adjacent to the
// domain in the file and none of them is in it, and the only thing that showed that was asking who
// calls them.
//
// **What could not leave, and what holds it.** Two functions of this domain are still in the
// monolith: `handleFileHttpRoute` and `sendFileHttpResponse`. Both reach `writeNotFound` and
// `writeJsonHttpResponse`, whose other consumer is `routeRuntimeHealth` — generic HTTP response
// writers owned by the HTTP layer, which is batch 8. A migrated module may not import from the
// monolith, so they follow their blocker. The holder is a domain and not the composition core, and
// it is a domain that has not run yet rather than the last one, so batch 8 lifts those two along
// with the writers and imports the rest from here. Nothing else of this domain is held: the upload
// lifecycle, both URL paths, the S3 signature, both engines and the metadata table are all here.
//
// `fileRowForOwner` and `contentTypeForFile` are *called* only by those two and moved anyway,
// because they are storage logic rather than plumbing — ownership resolution over an id or an
// absolute File path, and the inline content-type allow-list — and leaving them would have split
// `resolveLiveFileReference` from its caller for no gain. The monolith imports both back.
//
// **Why this batch also created `maybe-promise.ts`.** Closing the graph left one more thing outside
// the domain, and it was not a later batch's: `thenIfPromise` and `chainMaybePromise`, the sync/async
// bridge six domains use and none owns. Left in the monolith they would have held
// `singleLiveFileRowByPath`, `singleActiveFileRowByPath` and `createFileStorageTables` — and through
// the first, `resolveLiveFileReference`, `createPendingFileUpload`, `getPrivateFileUrl`,
// `createPublicFileUrl`, `deletePrivateFile` and `fileRowForOwner`. That is the whole upload
// lifecycle and both URL paths held by a four-line utility, which is exactly the case
// `runtime-errors.js` was created for in batch 3. See that module's header for the argument.
//
// **What is exported and what is not.** 24 of the 51 are exported and 27 are private, against 9
// exported and 42 registered before the move. Under the emitted list every one of the 42 had to be
// an entry in `SERVER_RUNTIME_SOURCE_FUNCTIONS` or become a `ReferenceError` in a deployed Capsule,
// so "private" was not a thing this domain could be. It is now: `s3Request`, `s3SigningKey`,
// `s3Hmac`, `s3Sha256Hex`, `s3SignedHeaders`, `s3RequestBodyBuffer`, `s3EncodedPathSegment`,
// `s3AmzDate`, `s3StorageNamespace` and `s3ObjectNotFoundError` — the whole S3 request path bar the
// three pure functions the skew probe calls — are named in no list at all.
//
// The exports are not a designed interface. They are the names something outside this file still
// resolves, in three groups:
//
//   - What the monolith calls: `createRuntimeFileStorageAdapter` (`openDevDatabase`),
//     `checkRuntimeFileStorage` (the runtime health route), `createFileStorageTables` (the shared
//     adapter method set), the five the WebSocket hub dispatches — `createPendingFileUpload`,
//     `getPrivateFileUrl`, `createPublicFileUrl`, `revokePublicFileUrl`, `deletePrivateFile` — the
//     four the privileged Server-role File API reaches (`resolvePrivilegedLiveFileReference`,
//     `fileMetadataFromRow`, `createStructuredFileError` and two of the five above), the two the
//     ACL storage helper resolves a File reference with (`normalizeAbsoluteFilePath`,
//     `isAbsoluteFilePath`), and the three the two stranded HTTP functions need
//     (`completePendingFileUpload`, `fileRowForOwner`, `contentTypeForFile`).
//   - What `test/database-adapter.test.js` imports through the re-export bridge: both engine
//     constructors and eight of the lifecycle entry points. Those are named imports, so they resolve
//     or fail to compile.
//
// **Six more were exported until ticket 05, and are private again now.** `s3Signature`,
// `s3CanonicalPath`, `s3ObjectKey`, `validatePublicUrlExpiry`, `normalizeFileName` and
// `fileMetadataFromUpload` were exported for the two-bundle skew probe and for nothing else — a
// deliberate widening at the time, because that probe was synchronous while this domain's entry
// points are `async` and take a database adapter, so without the six the only limbs it could compare
// were the two engine constructors and the AWS SigV4 signature, the File path rules and the
// public-URL expiry gate would have been carried into every deployed Capsule uncompared. The probe
// went with the emitted-list builder, so the widening had nothing left to serve and the six are back
// behind the module boundary where the domain's own header says they belong.
//
// `resolveLiveFileReference` is this module's census sentinel in
// `test/database-adapter-engine-seam.test.js`, and it is private for the sixth batch running. It is
// the function every ownership-scoped File lookup passes through — five callers here, and no honest
// edit to this domain removes it — and it is exported from nothing and registered in nothing. Under
// the emitted list it was an entry, so it was visible to those guards by being registered; finding
// it there now is the evidence that 27 newly-private storage helpers, most of the S3 request path
// among them, did not leave the census by becoming private.
//
// **Why `node:crypto` is reached through `process.getBuiltinModule` and not imported.** ADR-0042,
// for the third domain to need it. `s3Hmac` and `s3Sha256Hex` are synchronous and inside the
// signature calculation `s3Request` builds before it opens a socket, so `await import(…)` would
// change their signatures and every caller's, and neither `createHmac` nor a synchronous
// `createHash` has a Web Crypto equivalent. `randomUUID` does — mail reaches the global for exactly
// that reason — but this module already binds the namespace for the other two, and one mechanism is
// better than two in one file, so the six `randomUUID` call sites take the accessor as
// `auth-runtime.ts`'s four do. Those eight lines are the only ones here that are not byte-identical
// to the region they moved out of.
//
// The accessor is a namespace binding and not a destructuring, for the `bin/` renaming reason
// ADR-0041 and ADR-0042 both record: `bin/sporades.js` is the whole of `src/` in one esbuild scope,
// so a top-level `createHash` here would collide with `server-runtime-source.ts`'s
// `import … from "node:crypto"` and esbuild would rename one side, leaving every still-registered
// runtime function travelling into the emitted bundle as source text calling the renamed name.
// `nodeCryptoModule` collides with `auth-runtime.ts` and `jobs-runtime.ts`, which is safe and
// deliberate: a private module-scope name never leaves its module, so esbuild renames its
// declaration and its uses together.
//
// **The three `await import(…)` calls survive as themselves.** `s3Request` picks its transport with
// `await import(isHttps ? "node:https" : "node:http")`, and the local engine reaches
// `node:fs/promises` and `node:path` the same way. esbuild rewrites the conditional specifier into
// two analyzable dynamic imports and emits all of them verbatim, so the carrier's metafile check
// sees only builtins behind `kind: "dynamic-import"` — which is the one external ADR-0041 allows,
// and the route the SMTP transport has always taken.
import { traceRuntimeOperation } from "./runtime-request-context.js";
import { assertAllowedFileMimeType, normalizeFileMimeType } from "./file-policy.js";
import { chainMaybePromise, thenIfPromise } from "./maybe-promise.js";
import { allowFileUpload, applyFileAcl, bindPostgresAclDependencyLocking } from "./acl-runtime.js";
import { enclosingPromiseCombinatorRoot, promiseCompositionRootCandidate, releasePromiseObserver, retainPromiseObserver } from "./promise-coordinator.js";
// Synchronous access to a Node builtin without an import — see the header. `process` is a global in
// both places this module runs: `dist/file-storage-runtime.js` loaded as an ES module, and the
// esbuild IIFE the emitted-list bundle splices into a deployed Capsule.
const nodeCryptoModule = process.getBuiltinModule("node:crypto");
export async function createRuntimeFileStorageAdapter({ config = {}, databasePath, serviceEnv = {} }) {
    const path = await import("node:path");
    if (config.services?.storage?.engine === "minio" && serviceEnv.SPORADES_SERVICE_STORAGE_ENGINE === "minio") {
        return createS3CompatibleFileStorageAdapter({
            endpoint: serviceEnv.SPORADES_SERVICE_STORAGE_ENDPOINT ?? "",
            bucket: serviceEnv.SPORADES_SERVICE_STORAGE_BUCKET ?? "sporades",
            region: serviceEnv.SPORADES_SERVICE_STORAGE_REGION ?? "us-east-1",
            accessKey: serviceEnv.SPORADES_SERVICE_STORAGE_ACCESS_KEY ?? "",
            secretKey: serviceEnv.SPORADES_SERVICE_STORAGE_SECRET_KEY ?? "",
            namespace: serviceEnv.SPORADES_SERVICE_STORAGE_NAMESPACE ?? "capsule",
        });
    }
    return createLocalFileStorageAdapter({
        storagePath: config.files?.storagePath ?? path.join(path.dirname(databasePath), "files"),
    });
}
export function createLocalFileStorageAdapter({ storagePath }) {
    if (typeof storagePath !== "string" || storagePath.length === 0) {
        throw new Error("Local file storage requires a storagePath.");
    }
    return {
        engine: "local",
        storagePath,
        async writeFileVersion({ fileId, version, bytes }) {
            const { mkdir, writeFile } = await import("node:fs/promises");
            await mkdir(localFileStoragePath(storagePath, fileId), { recursive: true });
            await writeFile(localFileVersionPath(storagePath, fileId, version), bytes);
        },
        async readFileVersion({ fileId, version }) {
            const { readFile } = await import("node:fs/promises");
            return await readFile(localFileVersionPath(storagePath, fileId, version));
        },
        async statFileVersion({ fileId, version }) {
            const { stat } = await import("node:fs/promises");
            return { size: (await stat(localFileVersionPath(storagePath, fileId, version))).size };
        },
        // `range` is inclusive at both ends and must lie within the stored bytes.
        async openFileVersionStream({ fileId, version, range }) {
            const { createReadStream } = await import("node:fs");
            const stream = createReadStream(localFileVersionPath(storagePath, fileId, version), range);
            await new Promise((resolve, reject) => {
                const cleanup = () => {
                    stream.removeListener("open", opened);
                    stream.removeListener("error", failed);
                };
                const opened = () => { cleanup(); resolve(); };
                const failed = (error) => { cleanup(); stream.destroy(); reject(error); };
                stream.once("open", opened);
                stream.once("error", failed);
            });
            return stream;
        },
        async deleteFileVersion({ fileId, version }) {
            const { rm } = await import("node:fs/promises");
            await rm(localFileVersionPath(storagePath, fileId, version), { force: true });
        },
        async checkHealth() {
            const { mkdir, rm, writeFile } = await import("node:fs/promises");
            const path = await import("node:path");
            const probeDirectory = path.join(storagePath, ".sporades-health");
            const probeFile = path.join(probeDirectory, `${nodeCryptoModule.randomUUID()}.tmp`);
            try {
                await mkdir(probeDirectory, { recursive: true });
                await writeFile(probeFile, "");
                await rm(probeFile, { force: true });
                return { ok: true };
            }
            catch {
                await rm(probeFile, { force: true }).catch(() => { });
                return { ok: false };
            }
        },
        close() { },
    };
}
function localFileStoragePath(storagePath, fileId) {
    return `${storagePath}/${fileId}`;
}
function localFileVersionPath(storagePath, fileId, version) {
    return `${localFileStoragePath(storagePath, fileId)}/${version}`;
}
export function createS3CompatibleFileStorageAdapter({ endpoint, bucket, region, accessKey, secretKey, namespace, }) {
    if (typeof endpoint !== "string" || endpoint.length === 0) {
        throw new Error("S3-compatible file storage requires an endpoint.");
    }
    if (typeof bucket !== "string" || bucket.length === 0) {
        throw new Error("S3-compatible file storage requires a bucket.");
    }
    if (typeof region !== "string" || region.length === 0) {
        throw new Error("S3-compatible file storage requires a region.");
    }
    if (typeof accessKey !== "string" || accessKey.length === 0 || typeof secretKey !== "string" || secretKey.length === 0) {
        throw new Error("S3-compatible file storage requires access credentials.");
    }
    const isolatedNamespace = s3StorageNamespace(namespace);
    const config = { endpoint, bucket, region, accessKey, secretKey };
    let bucketReady = false;
    const ensureBucket = async () => {
        if (bucketReady) {
            return;
        }
        const head = await s3Request(config, { method: "HEAD", key: null });
        if (head.statusCode === 404) {
            const created = await s3Request(config, { method: "PUT", key: null, body: Buffer.alloc(0) });
            if (created.statusCode < 200 || created.statusCode >= 300) {
                throw new Error(`S3-compatible file storage bucket setup failed with HTTP ${created.statusCode}.`);
            }
        }
        else if (head.statusCode < 200 || head.statusCode >= 300) {
            throw new Error(`S3-compatible file storage bucket check failed with HTTP ${head.statusCode}.`);
        }
        bucketReady = true;
    };
    return {
        engine: "s3-compatible",
        endpoint,
        bucket,
        region,
        namespace: isolatedNamespace,
        objectKeyPrefix: `${isolatedNamespace}/files`,
        async writeFileVersion({ fileId, version, bytes }) {
            await ensureBucket();
            const result = await s3Request(config, {
                method: "PUT",
                key: s3ObjectKey(isolatedNamespace, fileId, version),
                body: bytes,
            });
            if (result.statusCode < 200 || result.statusCode >= 300) {
                throw new Error(`S3-compatible file write failed with HTTP ${result.statusCode}.`);
            }
        },
        async readFileVersion({ fileId, version }) {
            const result = await s3Request(config, {
                method: "GET",
                key: s3ObjectKey(isolatedNamespace, fileId, version),
            });
            if (result.statusCode === 404) {
                throw s3ObjectNotFoundError();
            }
            if (result.statusCode < 200 || result.statusCode >= 300) {
                throw new Error(`S3-compatible file read failed with HTTP ${result.statusCode}.`);
            }
            return result.body;
        },
        async statFileVersion({ fileId, version }) {
            const result = await s3Request(config, {
                method: "HEAD",
                key: s3ObjectKey(isolatedNamespace, fileId, version),
            });
            if (result.statusCode === 404) {
                throw s3ObjectNotFoundError();
            }
            if (result.statusCode < 200 || result.statusCode >= 300) {
                throw new Error(`S3-compatible file stat failed with HTTP ${result.statusCode}.`);
            }
            const contentLength = result.headers["content-length"];
            if (!/^\d+$/.test(contentLength ?? "")) {
                throw new Error("S3-compatible file stat returned no object size.");
            }
            return { size: Number(contentLength) };
        },
        // `range` is inclusive at both ends and must lie within the stored bytes.
        async openFileVersionStream({ fileId, version, range }) {
            const response = await s3RequestStream(config, {
                method: "GET",
                key: s3ObjectKey(isolatedNamespace, fileId, version),
                range,
            });
            if (response.statusCode === 404) {
                response.resume();
                throw s3ObjectNotFoundError();
            }
            if ((response.statusCode ?? 0) < 200 || (response.statusCode ?? 0) >= 300) {
                response.resume();
                throw new Error(`S3-compatible file read failed with HTTP ${response.statusCode ?? 0}.`);
            }
            // A service that ignores Range answers 200 with the whole object. Never relabel those bytes.
            if (range && (response.statusCode !== 206 || !response.headers["content-range"]?.startsWith(`bytes ${range.start}-${range.end}/`))) {
                response.destroy();
                throw new Error("S3-compatible file storage did not return the requested byte range.");
            }
            return response;
        },
        async deleteFileVersion({ fileId, version }) {
            const result = await s3Request(config, {
                method: "DELETE",
                key: s3ObjectKey(isolatedNamespace, fileId, version),
            });
            if (result.statusCode === 404) {
                return;
            }
            if (result.statusCode < 200 || result.statusCode >= 300) {
                throw new Error(`S3-compatible file delete failed with HTTP ${result.statusCode}.`);
            }
        },
        async checkHealth() {
            try {
                await ensureBucket();
                return { ok: true, adapter: "s3-compatible" };
            }
            catch {
                return { ok: false, adapter: "s3-compatible" };
            }
        },
        close() { },
    };
}
function s3ObjectKey(namespace, fileId, version) {
    return `${namespace}/files/${fileId}/${version}`;
}
async function s3Request(config, { method, key = null, body = null }) {
    const endpoint = new URL(config.endpoint);
    const isHttps = endpoint.protocol === "https:";
    const transport = await import(isHttps ? "node:https" : "node:http");
    const payload = s3RequestBodyBuffer(body);
    const amzDate = s3AmzDate(new Date());
    const date = amzDate.slice(0, 8);
    const pathname = s3CanonicalPath(endpoint.pathname, config.bucket, key);
    const payloadHash = s3Sha256Hex(payload);
    const headers = s3SignedHeaders({
        "host": endpoint.host,
        "x-amz-content-sha256": payloadHash,
        "x-amz-date": amzDate,
    });
    headers.authorization = s3Signature({
        method,
        pathname,
        query: "",
        headers,
        payloadHash,
        accessKey: config.accessKey,
        secretKey: config.secretKey,
        region: config.region,
        date,
        amzDate,
    });
    return await new Promise((resolve, reject) => {
        const request = transport.request({
            protocol: endpoint.protocol,
            hostname: endpoint.hostname,
            port: endpoint.port || undefined,
            method,
            path: `${pathname}${endpoint.search}`,
            headers: {
                ...headers,
                "content-length": payload.length,
            },
        }, (response) => {
            const chunks = [];
            response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
            response.on("end", () => {
                resolve({
                    statusCode: response.statusCode ?? 0,
                    headers: response.headers,
                    body: Buffer.concat(chunks),
                });
            });
        });
        request.on("error", reject);
        if (payload.length > 0) {
            request.write(payload);
        }
        request.end();
    });
}
async function s3RequestStream(config, { method, key = null, range }) {
    const endpoint = new URL(config.endpoint);
    const isHttps = endpoint.protocol === "https:";
    const transport = await import(isHttps ? "node:https" : "node:http");
    const payload = Buffer.alloc(0);
    const amzDate = s3AmzDate(new Date());
    const date = amzDate.slice(0, 8);
    const pathname = s3CanonicalPath(endpoint.pathname, config.bucket, key);
    const payloadHash = s3Sha256Hex(payload);
    const headers = s3SignedHeaders({ "host": endpoint.host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate, ...(range ? { range: `bytes=${range.start}-${range.end}` } : {}) });
    headers.authorization = s3Signature({ method, pathname, query: "", headers, payloadHash, accessKey: config.accessKey, secretKey: config.secretKey, region: config.region, date, amzDate });
    return await new Promise((resolve, reject) => {
        const request = transport.request({ protocol: endpoint.protocol, hostname: endpoint.hostname, port: endpoint.port || undefined, method, path: `${pathname}${endpoint.search}`, headers: { ...headers, "content-length": 0 } }, resolve);
        request.on("error", reject);
        request.end();
    });
}
function s3RequestBodyBuffer(body) {
    if (body === null || body === undefined) {
        return Buffer.alloc(0);
    }
    if (Buffer.isBuffer(body)) {
        return body;
    }
    if (body instanceof Uint8Array) {
        return Buffer.from(body);
    }
    return Buffer.from(String(body));
}
function s3SignedHeaders(headers) {
    return Object.fromEntries(Object.entries(headers)
        .map(([name, value]) => [name.toLowerCase(), String(value).trim()])
        .sort(([left], [right]) => left.localeCompare(right)));
}
function s3Signature({ method, pathname, query, headers, payloadHash, accessKey, secretKey, region, date, amzDate, }) {
    const signedHeaders = Object.keys(headers).join(";");
    const canonicalHeaders = Object.entries(headers)
        .map(([name, value]) => `${name}:${value}\n`)
        .join("");
    const canonicalRequest = [method, pathname, query, canonicalHeaders, signedHeaders, payloadHash].join("\n");
    const credentialScope = `${date}/${region}/s3/aws4_request`;
    const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, s3Sha256Hex(canonicalRequest)].join("\n");
    const signature = s3Hmac(s3SigningKey(secretKey, date, region), stringToSign).toString("hex");
    return `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}
function s3SigningKey(secretKey, date, region) {
    const dateKey = s3Hmac(`AWS4${secretKey}`, date);
    const dateRegionKey = s3Hmac(dateKey, region);
    const dateRegionServiceKey = s3Hmac(dateRegionKey, "s3");
    return s3Hmac(dateRegionServiceKey, "aws4_request");
}
function s3CanonicalPath(basePath, bucket, key) {
    const base = String(basePath ?? "")
        .split("/")
        .filter(Boolean);
    const parts = [...base, bucket, ...(key ? String(key).split("/") : [])].map(s3EncodedPathSegment);
    return `/${parts.join("/")}`;
}
function s3EncodedPathSegment(segment) {
    return encodeURIComponent(segment).replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}
function s3StorageNamespace(namespace) {
    if (typeof namespace !== "string" || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(namespace)) {
        throw new Error("S3-compatible file storage requires a capsule storage namespace.");
    }
    return `capsules/${namespace}`;
}
function s3AmzDate(date) {
    return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}
function s3Hmac(key, data) {
    return nodeCryptoModule.createHmac("sha256", key).update(data).digest();
}
function s3Sha256Hex(data) {
    return nodeCryptoModule.createHash("sha256").update(data).digest("hex");
}
function s3ObjectNotFoundError() {
    const error = new Error("S3-compatible file object not found.");
    error.code = "ENOENT";
    return error;
}
export async function checkRuntimeFileStorage(database) {
    return await database.fileStorage.checkHealth();
}
// The one definition of the File metadata storage bootstrap, for every engine. Chained rather than
// fired, and outside any transaction, for the reasons `createAnonymousAuthTables` records.
export function createFileStorageTables(sqlite) {
    const sql = sqlite.dialect.sql;
    return chainMaybePromise([
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_file_buckets] (" +
            "[id] TEXT PRIMARY KEY, " +
            "[ownerId] TEXT NOT NULL, " +
            "[name] TEXT NOT NULL, " +
            "[createdAt] TEXT NOT NULL, " +
            "UNIQUE([ownerId], [name])" +
            ")")),
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_files] (" +
            "[id] TEXT PRIMARY KEY, " +
            "[ownerId] TEXT NOT NULL, " +
            "[bucketId] TEXT NOT NULL, " +
            "[bucketName] TEXT NOT NULL, " +
            "[path] TEXT NOT NULL, " +
            "[name] TEXT NOT NULL, " +
            "[type] TEXT NOT NULL, " +
            "[size] INTEGER NOT NULL, " +
            "[version] TEXT NOT NULL, " +
            "[status] TEXT NOT NULL, " +
            "[createdAt] TEXT NOT NULL, " +
            "[updatedAt] TEXT NOT NULL, " +
            "[deletedAt] TEXT" +
            ")")),
        () => sqlite.dialect.addMissingColumn(sqlite, "sporades_files", "path", "TEXT"),
        () => sqlite.exec(sql(filePathBackfillSql())),
        () => sqlite.exec(sql("CREATE INDEX IF NOT EXISTS [sporades_files_created_live] ON [sporades_files] ([createdAt], [id]) WHERE [deletedAt] IS NULL AND [status] = 'uploaded'")),
        () => sqlite.exec(sql(activeFilePathDedupeSql())),
        () => sqlite.exec(sql("CREATE INDEX IF NOT EXISTS [sporades_files_path_live] ON [sporades_files] ([path], [deletedAt], [status])")),
        () => sqlite.exec(sql("CREATE UNIQUE INDEX IF NOT EXISTS [sporades_files_path_active_unique] " +
            "ON [sporades_files] ([path]) WHERE [deletedAt] IS NULL AND [status] IN ('pending', 'uploaded')")),
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_file_uploads] (" +
            "[id] TEXT PRIMARY KEY, " +
            "[fileId] TEXT NOT NULL, " +
            "[ownerId] TEXT NOT NULL, " +
            "[bucketId] TEXT NOT NULL, " +
            "[bucketName] TEXT NOT NULL, " +
            "[path] TEXT NOT NULL, " +
            "[name] TEXT NOT NULL, " +
            "[type] TEXT NOT NULL, " +
            "[version] TEXT NOT NULL, " +
            "[expectedSize] INTEGER NOT NULL, " +
            "[createdAt] TEXT NOT NULL" +
            ")")),
        () => ensureFileUploadTargetColumns(sqlite),
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_file_public_urls] (" +
            "[id] TEXT PRIMARY KEY, " +
            "[fileId] TEXT NOT NULL, " +
            "[ownerId] TEXT NOT NULL, " +
            "[version] TEXT NOT NULL, " +
            "[expiresAt] TEXT, " +
            "[createdAt] TEXT NOT NULL, " +
            "[revokedAt] TEXT" +
            ")")),
        // Runtime-private ingress receipts. The identity columns are intentionally queryable:
        // endpoint transactions lock and classify a lease without scanning JSON payloads.
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_file_ingress] ([key] TEXT PRIMARY KEY, [leaseId] TEXT, [state] TEXT, [actorId] TEXT, [authorityKind] TEXT, [authorityId] TEXT, [ownerId] TEXT, [principalNamespace] TEXT, [principalKeyDigest] TEXT, [endpointMethod] TEXT, [endpointPath] TEXT, [requestKey] TEXT, [partKey] TEXT, [expiresAt] TEXT, [sweepToken] TEXT, [payload] TEXT NOT NULL, [updatedAt] TEXT NOT NULL)")),
        () => ensureFileIngressColumns(sqlite),
        () => sqlite.exec(sql("CREATE TABLE IF NOT EXISTS [sporades_file_ingress_audit_outbox] ([claimId] TEXT PRIMARY KEY, [state] TEXT NOT NULL, [claimToken] TEXT, [createdAt] TEXT NOT NULL, [updatedAt] TEXT NOT NULL, [deliveredAt] TEXT)")),
        () => sqlite.exec(sql("CREATE INDEX IF NOT EXISTS [sporades_file_ingress_audit_outbox_pending] ON [sporades_file_ingress_audit_outbox] ([state], [createdAt], [claimId])")),
    ]);
}
async function readRequestBytes(request, maxBytes) {
    const chunks = [];
    let total = 0;
    for await (const chunk of request) {
        total += chunk.length;
        if (total > maxBytes) {
            throw createStructuredFileError("File is too large.", `Choose a file at or below ${maxBytes} bytes, or raise files.maxSizeBytes in sporades.json.`);
        }
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}
export function contentTypeForFile(type) {
    if (typeof type !== "string") {
        return "application/octet-stream";
    }
    const normalized = type.split(";")[0].trim().toLowerCase();
    // Only passive types belong here: nothing a browser can run as a document (HTML, SVG, XML, PDF).
    const safeInlineTypes = new Set([
        "text/plain",
        "image/png",
        "image/jpeg",
        "image/gif",
        "image/webp",
        "image/avif",
        "image/bmp",
        "audio/mpeg",
        "audio/mp4",
        "audio/aac",
        "audio/ogg",
        "audio/wav",
        "audio/flac",
        "audio/webm",
        "video/mp4",
        "video/webm",
    ]);
    // Names browsers and operating systems give the same formats, served under the registered type.
    const inlineTypeAliases = new Map([
        ["audio/mp3", "audio/mpeg"],
        ["audio/m4a", "audio/mp4"],
        ["audio/x-m4a", "audio/mp4"],
        ["audio/x-aac", "audio/aac"],
        ["audio/opus", "audio/ogg"],
        ["audio/wave", "audio/wav"],
        ["audio/x-wav", "audio/wav"],
        ["audio/vnd.wave", "audio/wav"],
        ["audio/x-flac", "audio/flac"],
        ["video/x-m4v", "video/mp4"],
    ]);
    const inlineType = inlineTypeAliases.get(normalized) ?? normalized;
    return safeInlineTypes.has(inlineType) ? inlineType : "application/octet-stream";
}
export async function createPendingFileUpload(database, auth, message) {
    return traceRuntimeOperation("sporades.file.upload.prepare", () => createPendingFileUploadOperation(database, auth, message), result => result.ok ? "success" : "denied");
}
async function createPendingFileUploadOperation(database, auth, message) {
    const input = message.file ?? {};
    const size = Number(input.size ?? 0);
    if (!Number.isFinite(size) || size < 0) {
        return {
            ok: false,
            error: createStructuredFileError("Invalid file size.", "Pass a browser File or Blob with a finite size."),
        };
    }
    if (size > database.fileMaxSizeBytes) {
        return {
            ok: false,
            error: createStructuredFileError("File is too large.", `Choose a file at or below ${database.fileMaxSizeBytes} bytes, or raise files.maxSizeBytes in sporades.json.`),
        };
    }
    try {
        assertAllowedFileMimeType(database.fileAllowedMimeTypes, input.type);
    }
    catch (error) {
        return { ok: false, error: { message: error.message, hint: error.hint, code: error.code } };
    }
    return await withFileUploadPathLock("capsule", async () => {
        const now = new Date().toISOString();
        const replacing = message.replace === true;
        const replaceReference = message.fileReference ?? message.fileId;
        const resolvedReplacement = replacing ? await resolveLiveFileReference(database, auth.userId, replaceReference) : { ok: true, row: null };
        if (!resolvedReplacement.ok) {
            return resolvedReplacement;
        }
        const existingByReference = resolvedReplacement.row;
        if (replacing && !existingByReference) {
            return {
                ok: false,
                error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
            };
        }
        // Canonicalize before deriving the filename so policy and publication agree,
        // including raw requests and replacements that inherit their path. This must
        // happen before resolving a bucket or publishing any pending upload state.
        let normalizedPath;
        try {
            const effectivePath = input.path ?? existingByReference?.path;
            normalizedPath = effectivePath == null ? null : normalizeAbsoluteFilePath(effectivePath);
        }
        catch (error) {
            return {
                ok: false,
                error: createStructuredFileError(error.message, error.hint ?? "Pass a valid absolute File path."),
            };
        }
        const name = normalizeFileName(input.name, normalizedPath);
        const targetPath = normalizedPath ?? `/default/${name}`;
        if (database.fileAcl?.resolve?.("upload") && !await allowFileUpload(database, auth, {
            sizeBytes: size,
            mimeType: normalizeFileMimeType(input.type),
            name,
        })) {
            return { ok: false, error: { ...createStructuredFileError("File upload denied.", "The Capsule upload policy denied this file."), code: "FILE_UPLOAD_DENIED" } };
        }
        return await database.adapter.withTransaction(async (sqlite) => {
            const transactionDatabase = { ...database, sqlite, adapter: sqlite };
            let target;
            try {
                target =
                    replacing && existingByReference && (input.path === undefined || input.path === null)
                        ? { bucket: { id: existingByReference.bucketId, name: existingByReference.bucketName }, path: targetPath }
                        : await resolveFileWriteTarget(transactionDatabase, auth.userId, targetPath, now);
            }
            catch (error) {
                return {
                    ok: false,
                    error: createStructuredFileError(error.message, error.hint ?? "Pass a valid absolute File path."),
                };
            }
            const existingByPath = target.path ? await singleActiveFileRowByPath(transactionDatabase, target.path) : null;
            if (existingByPath?.ambiguous) {
                return ambiguousFileReferenceError(target.path);
            }
            if (existingByPath && existingByPath.ownerId !== auth.userId) {
                return {
                    ok: false,
                    error: createStructuredFileError("File path already exists.", "Choose another absolute File path or ask the owning user to delete the existing file first."),
                };
            }
            const pendingByPath = !existingByReference && !existingByPath && target.path
                ? await sqlite.selectPendingFileUploadByPath(target.path)
                : null;
            const existing = existingByReference ?? existingByPath;
            const fileId = existing?.id ?? (pendingByPath?.ownerId === auth.userId ? pendingByPath.fileId : null) ?? nodeCryptoModule.randomUUID();
            const uploadId = nodeCryptoModule.randomUUID();
            const version = nodeCryptoModule.randomUUID();
            const type = database.fileAllowedMimeTypes ? normalizeFileMimeType(input.type) : String(input.type ?? "application/octet-stream");
            await sqlite.deleteFileUploadsForPath(target.path);
            try {
                await sqlite.insertFileUpload({
                    id: uploadId,
                    fileId,
                    ownerId: auth.userId,
                    bucketId: target.bucket.id,
                    bucketName: target.bucket.name,
                    path: target.path,
                    name,
                    type,
                    version,
                    expectedSize: size,
                    createdAt: now,
                });
            }
            catch (error) {
                if (!isUniqueConstraintError(error))
                    throw error;
                const current = await sqlite.selectPendingFileUploadByPath(target.path);
                if (!current)
                    throw error;
                return {
                    ok: true,
                    data: {
                        uploadUrl: `/__sporades/uploads/${current.id}`,
                        method: "PUT",
                        headers: {},
                        file: fileMetadataFromUpload(current),
                    },
                    error: null,
                };
            }
            return {
                ok: true,
                data: {
                    uploadUrl: `/__sporades/uploads/${uploadId}`,
                    method: "PUT",
                    headers: {},
                    file: fileMetadataFromUpload({
                        fileId,
                        bucketName: target.bucket.name,
                        path: target.path,
                        name,
                        type,
                        expectedSize: size,
                        version,
                    }),
                },
                error: null,
            };
        });
    });
}
export async function completePendingFileUpload(database, uploadId, request, websocketHub = null) {
    return traceRuntimeOperation("sporades.file.upload", () => completePendingFileUploadOperation(database, uploadId, request, websocketHub), result => result.ok ? "success" : "denied");
}
async function completePendingFileUploadOperation(database, uploadId, request, websocketHub = null) {
    const upload = await database.adapter.selectFileUpload(uploadId);
    if (!upload) {
        return {
            ok: false,
            data: null,
            error: createStructuredFileError("Upload URL not found.", "Request a fresh upload URL from the Sporades client SDK."),
        };
    }
    const previousFile = await database.adapter.selectFileById(upload.fileId);
    try {
        websocketHub?.notifyFileEvent?.(upload.ownerId, {
            type: "file.upload.progress",
            fileId: upload.fileId,
            loaded: 0,
            total: upload.expectedSize,
        });
        const bytes = await readRequestBytes(request, database.fileMaxSizeBytes);
        if (database.fileAcl?.resolve?.("upload") && bytes.length !== upload.expectedSize) {
            throw Object.assign(new Error("File size differs from the admitted upload metadata."), {
                code: "FILE_UPLOAD_SIZE_MISMATCH", hint: "Request a fresh upload URL with the actual file size.",
            });
        }
        assertAllowedFileMimeType(database.fileAllowedMimeTypes, upload.type, bytes);
        const now = new Date().toISOString();
        const completion = await database.adapter.withTransaction(async (sqlite) => {
            const completed = await sqlite.completeFileUpload(upload, bytes.length, now);
            if (completed?.changes === 0) {
                return { ok: false, superseded: true };
            }
            // Consume the upload under its metadata lock before publishing shared version bytes.
            // Losing PUTs never write this version. Keep compensation inside the transaction so a
            // retried upload cannot acquire ownership before a failed writer finishes cleanup.
            try {
                await traceRuntimeOperation("sporades.file.bytes.write", () => database.fileStorage.writeFileVersion({ fileId: upload.fileId, version: upload.version, bytes }));
                await sqlite.revokePublicFileUrlsForFile(upload.fileId, now);
                return { ok: true, row: await sqlite.selectFileById(upload.fileId) };
            }
            catch (error) {
                await removeFileVersionBestEffort(database, upload.fileId, upload.version);
                throw error;
            }
        });
        if (!completion.ok && completion.superseded) {
            return {
                ok: false,
                data: null,
                error: createStructuredFileError("Upload URL was superseded.", "Request a fresh upload URL before retrying this file upload."),
            };
        }
        if (previousFile && previousFile.deletedAt == null && previousFile.status === "uploaded" && previousFile.version !== upload.version) {
            await removeFileVersionBestEffort(database, previousFile.id, previousFile.version);
        }
        const file = fileMetadataFromRow(completion.row);
        websocketHub?.notifyFileEvent?.(upload.ownerId, {
            type: "file.upload.complete",
            file,
        });
        return { ok: true, data: { file }, error: null };
    }
    catch (error) {
        const structuredError = isUniqueConstraintError(error)
            ? createStructuredFileError("Upload URL was superseded.", "Request a fresh upload URL before retrying this file upload.")
            : {
                message: error.message,
                hint: error.hint ?? "Request a fresh upload URL and retry.",
                ...(error.code ? { code: error.code } : {}),
            };
        websocketHub?.notifyFileEvent?.(upload.ownerId, {
            type: "file.upload.failed",
            fileId: upload.fileId,
            error: structuredError,
        });
        return {
            ok: false,
            data: null,
            error: structuredError,
        };
    }
}
export async function getPrivateFileUrl(database, auth, fileReference) {
    return traceRuntimeOperation("sporades.file.private_url", () => getPrivateFileUrlOperation(database, auth, fileReference), result => result.ok ? "success" : "denied");
}
async function getPrivateFileUrlOperation(database, auth, fileReference) {
    const resolved = await resolveAccessibleFileReference(database, auth, fileReference, "read");
    if (!resolved.ok) {
        return resolved;
    }
    const row = resolved.row;
    if (!row) {
        return {
            ok: false,
            error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
        };
    }
    return {
        ok: true,
        data: {
            url: `/__sporades/files/private/${row.id}?v=${encodeURIComponent(row.version)}`,
            file: fileMetadataFromRow(row),
        },
        error: null,
    };
}
export async function createPublicFileUrl(database, auth, fileReference, options = {}) {
    return traceRuntimeOperation("sporades.file.public_url.create", () => createPublicFileUrlOperation(database, auth, fileReference, options), result => result.ok ? "success" : "denied");
}
async function createPublicFileUrlOperation(database, auth, fileReference, options = {}) {
    const expiry = validatePublicUrlExpiry(options);
    if (!expiry.ok) {
        return expiry;
    }
    return await runFileMetadataTransaction(database, async (sqlite) => {
        const transactionDatabase = { ...database, sqlite, adapter: sqlite };
        bindPostgresAclDependencyLocking(transactionDatabase, sqlite);
        const resolved = await resolveLockedAccessibleFileReference(transactionDatabase, auth, fileReference, "publicUrl");
        if (!resolved.ok) {
            return resolved;
        }
        const row = resolved.row;
        if (!row) {
            return {
                ok: false,
                error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
            };
        }
        const id = nodeCryptoModule.randomUUID();
        const now = new Date().toISOString();
        await sqlite.insertPublicFileUrl({
            id,
            fileId: row.id,
            // A File ACL permits the operation; it does not transfer the File or
            // create an independent public capability. Keep revocation with the
            // File owner so a collaborating Team member cannot strand a URL that
            // the owner is unable to revoke.
            ownerId: row.ownerId,
            version: row.version,
            expiresAt: expiry.expiresAt,
            createdAt: now,
        });
        return {
            ok: true,
            data: {
                publicUrl: {
                    id,
                    fileId: row.id,
                    url: `/__sporades/files/public/${id}?v=${encodeURIComponent(row.version)}`,
                    expiresAt: expiry.expiresAt,
                    revokedAt: null,
                },
            },
            error: null,
        };
    });
}
export async function revokePublicFileUrl(database, auth, publicUrlId) {
    return traceRuntimeOperation("sporades.file.public_url.revoke", () => revokePublicFileUrlOperation(database, auth, publicUrlId), result => result.ok ? "success" : "denied");
}
async function revokePublicFileUrlOperation(database, auth, publicUrlId) {
    const now = new Date().toISOString();
    const result = await database.adapter.revokePublicFileUrl(publicUrlId, auth.userId, now);
    if (result.changes === 0) {
        return {
            ok: false,
            error: createStructuredFileError("Public file URL not found.", "Pass a public URL id owned by the current user."),
        };
    }
    return {
        ok: true,
        data: { publicUrl: { id: publicUrlId, revokedAt: now } },
        error: null,
    };
}
const currentUserFileApiState = new WeakMap();
let forwardedFilePromiseChildren = new WeakMap();
const forwardedFilePromiseNodes = new WeakMap();
let forwardedFilePromiseHookRetainers = 0;
let forwardedFilePromiseHookStack = [];
let forwardedFileResolverOperations = new WeakMap();
let forwardedFileRootPromises = new WeakSet();
const forwardedFileCallbackOperationSets = [];
let observingForwardedFilePromise = false;
const forwardedFileRejectionSettlementTimeoutMs = 1_000;
const forwardedFileActiveContinuationTimeoutMs = 2_000;
function isNativePromiseResolverPair(onFulfilled, onRejected) {
    return typeof onFulfilled === "function"
        && typeof onRejected === "function"
        && onFulfilled.name === ""
        && onRejected.name === ""
        && Function.prototype.toString.call(onFulfilled).includes("[native code]")
        && Function.prototype.toString.call(onRejected).includes("[native code]");
}
function registerForwardedFilePromiseNode(promise, operation, parent) {
    let nodes = forwardedFilePromiseNodes.get(promise);
    if (!nodes) {
        nodes = new Map();
        forwardedFilePromiseNodes.set(promise, nodes);
    }
    let node = nodes.get(operation);
    if (!node) {
        node = {
            promise,
            operation,
            children: new Set(),
            userChildren: new Set(),
            userContinuation: false,
            callbackStarted: false,
            composition: false,
            propagatesRejection: false,
            forwarded: false,
            outcome: "pending",
        };
        nodes.set(operation, node);
        operation.promiseNodes.add(node);
        for (const childReference of forwardedFilePromiseChildren.get(promise) ?? []) {
            const child = childReference.deref();
            if (child)
                registerForwardedFilePromiseNode(child, operation, node);
        }
        observingForwardedFilePromise = true;
        node.settlement = promise.then(() => { node.outcome = "fulfilled"; }, (reason) => {
            node.outcome = "rejected";
            node.rejectionReason = reason;
        });
        observingForwardedFilePromise = false;
    }
    if (parent && parent !== node)
        parent.children.add(node);
    return node;
}
function getForwardedFilePromiseNode(promise, operation) {
    return forwardedFilePromiseNodes.get(promise)?.get(operation);
}
const forwardedFilePromiseObserver = {
    init(promise, parent) {
        if (observingForwardedFilePromise)
            return;
        if (!parent) {
            forwardedFileRootPromises.add(promise);
        }
        if (parent) {
            let children = forwardedFilePromiseChildren.get(parent);
            if (!children) {
                children = new Set();
                forwardedFilePromiseChildren.set(parent, children);
            }
            for (const childReference of children) {
                if (!childReference.deref())
                    children.delete(childReference);
            }
            // The process-wide hook may remain active while other handlers run.
            // Keep only a weak edge so a long-lived parent cannot retain completed
            // continuations until every concurrent handler reaches quiescence.
            children.add(new WeakRef(promise));
        }
        const parentNodes = parent ? forwardedFilePromiseNodes.get(parent)?.values() : undefined;
        for (const parentNode of parentNodes ?? []) {
            const childNode = registerForwardedFilePromiseNode(promise, parentNode.operation, parentNode);
            const activePromise = forwardedFilePromiseHookStack.at(-1);
            // A continuation created directly by consumer code can bypass the own
            // methods via Promise.prototype.then.call(...). Internal adoption edges
            // are created while another tracked promise callback is active.
            if (!activePromise || !forwardedFilePromiseNodes.has(activePromise)) {
                childNode.userContinuation = true;
                parentNode.userChildren.add(childNode);
            }
        }
    },
    before(promise) {
        for (const node of forwardedFilePromiseNodes.get(promise)?.values() ?? []) {
            node.callbackStarted = true;
        }
        forwardedFilePromiseHookStack.push(promise);
    },
    after() {
        forwardedFilePromiseHookStack.pop();
    },
    settled(promise) {
        if (observingForwardedFilePromise)
            return;
        const activePromise = forwardedFilePromiseHookStack.at(-1);
        const callbackOperations = forwardedFileCallbackOperationSets.at(-1);
        const activeNodes = activePromise ? forwardedFilePromiseNodes.get(activePromise) : undefined;
        const operations = callbackOperations?.length
            ? callbackOperations
            : [...new Set([...(activeNodes?.values() ?? [])].map((node) => node.operation))];
        for (const operation of operations) {
            if (callbackOperations?.includes(operation) && forwardedFileRootPromises.has(promise)) {
                operation.exactForwardingPromiseObserved = true;
            }
            if (getForwardedFilePromiseNode(promise, operation))
                continue;
            registerForwardedFilePromiseNode(promise, operation, activePromise ? getForwardedFilePromiseNode(activePromise, operation) : undefined);
        }
    },
};
function retainForwardedFilePromiseHook(state) {
    if (state.promiseHookRetained)
        return;
    state.promiseHookRetained = true;
    forwardedFilePromiseHookRetainers += 1;
    retainPromiseObserver(forwardedFilePromiseObserver);
}
function releaseForwardedFilePromiseHook(state) {
    if (!state.promiseHookRetained)
        return;
    state.promiseHookRetained = false;
    forwardedFilePromiseHookRetainers -= 1;
    releasePromiseObserver(forwardedFilePromiseObserver);
    if (forwardedFilePromiseHookRetainers === 0) {
        forwardedFilePromiseHookStack = [];
        forwardedFileCallbackOperationSets.length = 0;
        forwardedFileResolverOperations = new WeakMap();
        forwardedFileRootPromises = new WeakSet();
        // Values in this WeakMap contain strong child references. Replace the
        // transient graph so a long-lived parent cannot retain completed handlers.
        forwardedFilePromiseChildren = new WeakMap();
    }
}
function findDiscardedForwardedFileRejection(operation) {
    const propagated = [...operation.promiseNodes].find((node) => node.propagatesRejection
        && node.userChildren.size === 0
        && node.outcome === "rejected");
    if (propagated)
        return propagated;
    const userContinuation = [...operation.promiseNodes].find((node) => node.userContinuation
        && !node.forwarded
        && node.userChildren.size === 0
        && node.outcome === "rejected");
    if (userContinuation)
        return userContinuation;
    let nextIndex = 0;
    const indexes = new Map();
    const lowLinks = new Map();
    const stack = [];
    const stacked = new Set();
    const components = [];
    const visit = (node) => {
        indexes.set(node, nextIndex);
        lowLinks.set(node, nextIndex);
        nextIndex += 1;
        stack.push(node);
        stacked.add(node);
        for (const child of node.children) {
            if (!indexes.has(child)) {
                visit(child);
                lowLinks.set(node, Math.min(lowLinks.get(node), lowLinks.get(child)));
            }
            else if (stacked.has(child)) {
                lowLinks.set(node, Math.min(lowLinks.get(node), indexes.get(child)));
            }
        }
        if (lowLinks.get(node) !== indexes.get(node))
            return;
        const component = [];
        let member;
        do {
            member = stack.pop();
            stacked.delete(member);
            component.push(member);
        } while (member !== node);
        components.push(component);
    };
    for (const node of operation.promiseNodes)
        if (!indexes.has(node))
            visit(node);
    const componentByNode = new Map();
    for (const component of components)
        for (const node of component)
            componentByNode.set(node, component);
    const discardedComponent = components.find((component) => component.some((node) => node.outcome === "rejected")
        && !component.some((node) => [...node.children].some((child) => componentByNode.get(child) !== component)));
    return discardedComponent?.find((node) => node.outcome === "rejected");
}
function descendsFromFilePromiseComposition(operation, target) {
    const pending = [...operation.promiseNodes].filter((node) => node.composition);
    const visited = new Set();
    while (pending.length > 0) {
        const node = pending.pop();
        if (node === target)
            return true;
        if (visited.has(node))
            continue;
        visited.add(node);
        pending.push(...node.children);
    }
    return false;
}
async function settleForwardedFileRejectionGraph(operation) {
    let deadline;
    let activeContinuationDeadline;
    const settledUserContinuations = new Set();
    while (true) {
        // Internal adoption promises may remain pending after the observable forwarding edge settles.
        // User continuations and identified combinator roots are the authority-bearing branches that
        // must settle before the File transaction can finish.
        const pendingNodes = [...operation.promiseNodes]
            .filter((node) => node.outcome === "pending" && (node.userContinuation || node.composition));
        if (pendingNodes.length === 0)
            return true;
        const userContinuations = pendingNodes
            .filter((node) => node.userContinuation && node.callbackStarted && !node.forwarded);
        if (userContinuations.length > 0) {
            // A consumer-provided rejection handler owns its eventual outcome. It may
            // legitimately perform work for longer than the detached-graph safety
            // budget, but it must not retain the transaction indefinitely.
            activeContinuationDeadline ??= Date.now() + forwardedFileActiveContinuationTimeoutMs;
            const remainingMs = activeContinuationDeadline - Date.now();
            if (remainingMs <= 0)
                return false;
            let timer;
            const settled = await Promise.race([
                Promise.all(userContinuations.map((node) => node.settlement)).then(() => true),
                new Promise((resolve) => { timer = setTimeout(() => resolve(false), remainingMs); }),
            ]);
            if (timer)
                clearTimeout(timer);
            if (!settled)
                return false;
            for (const node of userContinuations)
                settledUserContinuations.add(node);
            continue;
        }
        // Internal promises adopted by a user continuation can remain pending after
        // that continuation itself has reached the outcome Capsule code observes.
        // Ignore only descendants of that settled continuation, rather than an
        // unrelated pending aggregate elsewhere in the same File operation graph.
        if (settledUserContinuations.size > 0) {
            const continuationDescendants = new Set();
            const remaining = [...settledUserContinuations];
            while (remaining.length > 0) {
                const parent = remaining.pop();
                for (const child of parent.children) {
                    if (continuationDescendants.has(child))
                        continue;
                    continuationDescendants.add(child);
                    remaining.push(child);
                }
            }
            if (pendingNodes.every((node) => continuationDescendants.has(node)))
                return true;
        }
        deadline ??= Date.now() + forwardedFileRejectionSettlementTimeoutMs;
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0)
            return false;
        let timer;
        const settled = await Promise.race([
            Promise.all(pendingNodes.map((node) => node.settlement)).then(() => true),
            new Promise((resolve) => { timer = setTimeout(() => resolve(false), remainingMs); }),
        ]);
        if (timer)
            clearTimeout(timer);
        if (!settled)
            return false;
    }
}
function trackCurrentUserFileOperation(operation) {
    const decorate = (promise) => {
        Object.defineProperties(promise, {
            then: { configurable: true, get: () => {
                    if (!observingForwardedFilePromise) {
                        const compositionRoot = operation.enclosingCompositionRoot ?? promiseCompositionRootCandidate();
                        if (compositionRoot && compositionRoot !== promise) {
                            const parentNode = getForwardedFilePromiseNode(promise, operation);
                            const aggregateNode = registerForwardedFilePromiseNode(compositionRoot, operation, parentNode);
                            aggregateNode.forwarded = true;
                            aggregateNode.composition = true;
                            operation.exactForwardingPromiseObserved = true;
                        }
                    }
                    return (onFulfilled, onRejected) => {
                        let promiseResolveForwarding = false;
                        let trackPromiseResolveForwarding = false;
                        if (typeof onRejected === "function") {
                            promiseResolveForwarding = isNativePromiseResolverPair(onFulfilled, onRejected);
                            if (promiseResolveForwarding) {
                                trackPromiseResolveForwarding = !observingForwardedFilePromise;
                                if (trackPromiseResolveForwarding)
                                    operation.forwardedRejection = true;
                            }
                            if (trackPromiseResolveForwarding) {
                                let resolverOperations = forwardedFileResolverOperations.get(onRejected);
                                if (!resolverOperations) {
                                    resolverOperations = new Set();
                                    forwardedFileResolverOperations.set(onRejected, resolverOperations);
                                }
                                resolverOperations.add(operation);
                                forwardedFileResolverOperations.set(onFulfilled, resolverOperations);
                                const targetNode = getForwardedFilePromiseNode(promise, operation);
                                if (targetNode)
                                    targetNode.forwarded = true;
                            }
                            else if (!promiseResolveForwarding) {
                                // Native and bound application callbacks (for example console.error)
                                // are still deliberate rejection handlers. Only the anonymous pair
                                // installed by native PromiseResolve is internal forwarding.
                                operation.explicitRejectionHandler = true;
                            }
                        }
                        let continuation;
                        const fulfillmentHandler = trackPromiseResolveForwarding ? (value) => {
                            const resolverOperations = forwardedFileResolverOperations.get(onFulfilled) ?? new Set([operation]);
                            forwardedFileCallbackOperationSets.push([...resolverOperations]);
                            try {
                                return onFulfilled(value);
                            }
                            finally {
                                forwardedFileCallbackOperationSets.pop();
                            }
                        } : onFulfilled;
                        const rejectionHandler = trackPromiseResolveForwarding ? (reason) => {
                            const resolverOperations = forwardedFileResolverOperations.get(onRejected) ?? new Set([operation]);
                            forwardedFileCallbackOperationSets.push([...resolverOperations]);
                            let forwardedResult;
                            try {
                                forwardedResult = onRejected(reason);
                            }
                            finally {
                                forwardedFileCallbackOperationSets.pop();
                            }
                            if (forwardedResult && typeof forwardedResult.then === "function") {
                                // Native finally reject callbacks return a Promise that rethrows the
                                // original reason. This remains observable even when Capsule code
                                // cached Promise.prototype.finally before runtime instrumentation.
                                for (const resolverOperation of resolverOperations) {
                                    const parentNode = getForwardedFilePromiseNode(promise, resolverOperation);
                                    const continuationNode = registerForwardedFilePromiseNode(continuation, resolverOperation, parentNode);
                                    continuationNode.userContinuation = true;
                                    continuationNode.propagatesRejection = true;
                                    continuationNode.forwarded = false;
                                    parentNode?.userChildren.add(continuationNode);
                                    resolverOperation.exactForwardingPromiseObserved = true;
                                }
                            }
                            return forwardedResult;
                        } : onRejected;
                        continuation = Promise.prototype.then.call(promise, fulfillmentHandler, rejectionHandler);
                        const parentNode = getForwardedFilePromiseNode(promise, operation);
                        if (promiseResolveForwarding) {
                            // Native combinators attach resolver reactions through this method.
                            // Their reaction promise is forwarding plumbing, not a consumer-owned
                            // continuation that may wait without the detached-graph safety bound.
                            const continuationNode = getForwardedFilePromiseNode(continuation, operation);
                            if (continuationNode) {
                                continuationNode.forwarded = true;
                                continuationNode.userContinuation = false;
                                parentNode?.userChildren.delete(continuationNode);
                            }
                        }
                        else {
                            const continuationNode = registerForwardedFilePromiseNode(continuation, operation, parentNode);
                            continuationNode.userContinuation = true;
                            if (parentNode)
                                parentNode.userChildren.add(continuationNode);
                        }
                        return decorate(continuation);
                    };
                } },
            catch: { configurable: true, value: (onRejected) => {
                    if (typeof onRejected === "function")
                        operation.explicitRejectionHandler = true;
                    const continuation = Promise.prototype.then.call(promise, undefined, onRejected);
                    const parentNode = getForwardedFilePromiseNode(promise, operation);
                    const continuationNode = registerForwardedFilePromiseNode(continuation, operation, parentNode);
                    continuationNode.userContinuation = true;
                    if (parentNode)
                        parentNode.userChildren.add(continuationNode);
                    return decorate(continuation);
                } },
            finally: { configurable: true, value: (onFinally) => {
                    const continuation = Promise.prototype.finally.call(promise, onFinally);
                    const parentNode = getForwardedFilePromiseNode(promise, operation);
                    const continuationNode = registerForwardedFilePromiseNode(continuation, operation, parentNode);
                    continuationNode.userContinuation = true;
                    continuationNode.propagatesRejection = true;
                    if (parentNode)
                        parentNode.userChildren.add(continuationNode);
                    return decorate(continuation);
                } },
        });
        return promise;
    };
    return decorate(operation.promise);
}
export function bindCurrentUserFileDeleteState(context, sourceContext) {
    const state = sourceContext ? currentUserFileApiState.get(sourceContext) : undefined;
    if (state)
        currentUserFileApiState.set(context, state);
}
export function createCurrentUserFileApi(database, contextGetter, options = {}) {
    const state = {
        active: true,
        drainActive: false,
        pendingByteDeletes: [],
        pendingOperations: [],
        promiseHookRetained: false,
    };
    const initialContext = contextGetter?.();
    const admittedAuth = initialContext?.auth ? Object.freeze({ ...initialContext.auth }) : undefined;
    const admittedCredential = initialContext?.credential
        ? Object.freeze({ ...initialContext.credential })
        : undefined;
    if (initialContext)
        currentUserFileApiState.set(initialContext, state);
    // Credential-bearing handlers have a guaranteed drain/release boundary and
    // may build an outer chain before calling delete. Credentialless schedule and
    // privileged wrapper contexts cannot use this authority and are not retained.
    if (admittedCredential)
        retainForwardedFilePromiseHook(state);
    return Object.freeze({
        delete(fileReference) {
            const enclosingCompositionRoot = enclosingPromiseCombinatorRoot();
            const context = contextGetter?.();
            const activePromise = forwardedFilePromiseHookStack.at(-1);
            const registeredDrainContinuation = state.drainActive && !state.active && activePromise
                ? [...(forwardedFilePromiseNodes.get(activePromise)?.values() ?? [])]
                    .some((node) => node.operation.state === state)
                : false;
            if ((!state.active && !registeredDrainContinuation) || !context) {
                return Promise.reject(createStructuredFileError("File access is no longer active.", "Call ctx.files.delete(...) only while the Capsule handler is running."));
            }
            if (!admittedCredential || !admittedAuth) {
                return Promise.reject(createStructuredFileError("File deletion requires a user credential.", "Use ctx.files.delete(...) from a user-scoped handler or an audited privileged File operation for userless work."));
            }
            retainForwardedFilePromiseHook(state);
            const operation = deletePrivateFile(database, admittedAuth, fileReference, admittedCredential, database.__transactionActive
                ? (file) => {
                    state.pendingByteDeletes.push({ database: database.__rootDatabase ?? database, ...file });
                }
                : undefined, options.requireLiveActor === true).then((result) => {
                if (!result.ok)
                    throw result.error;
                return result.data.file;
            });
            const trackedOperation = {
                state,
                promise: operation,
                explicitRejectionHandler: false,
                forwardedRejection: false,
                exactForwardingPromiseObserved: false,
                enclosingCompositionRoot,
                promiseNodes: new Set(),
            };
            registerForwardedFilePromiseNode(operation, trackedOperation);
            state.pendingOperations.push(trackedOperation);
            return trackCurrentUserFileOperation(trackedOperation);
        },
    });
}
export async function drainCurrentUserFileOperations(context) {
    const state = context ? currentUserFileApiState.get(context) : undefined;
    try {
        if (state)
            state.drainActive = true;
        while (state?.pendingOperations.length) {
            const operations = state.pendingOperations.splice(0);
            observingForwardedFilePromise = true;
            let outcomesPromise;
            try {
                outcomesPromise = Promise.allSettled(operations.map((operation) => operation.promise));
            }
            finally {
                observingForwardedFilePromise = false;
            }
            const outcomes = await outcomesPromise;
            if (operations.some((operation) => operation.promiseNodes.size > 0)) {
                await new Promise((resolve) => setImmediate(resolve));
            }
            const graphSettled = await Promise.all(operations.map((operation) => settleForwardedFileRejectionGraph(operation)));
            const discardedRejections = operations.map((operation, index) => graphSettled[index]
                ? findDiscardedForwardedFileRejection(operation)
                : undefined);
            const rejectedIndex = outcomes.findIndex((outcome, index) => {
                if (outcome.status !== "rejected")
                    return false;
                if (!graphSettled[index])
                    return true;
                const operation = operations[index];
                const discardedForwarding = discardedRejections[index];
                if (discardedForwarding)
                    return true;
                if (operation.forwardedRejection && !operation.exactForwardingPromiseObserved
                    && ![...operation.promiseNodes].some((node) => !node.forwarded
                        && (node.outcome === "rejected" || (node.userContinuation && node.outcome === "fulfilled")))) {
                    return true;
                }
                const graphFailureWasHandled = operation.promiseNodes.size > 0 && !discardedForwarding;
                return !operation.explicitRejectionHandler && !graphFailureWasHandled;
            });
            if (rejectedIndex !== -1) {
                const discardedForwarding = discardedRejections[rejectedIndex];
                if (discardedForwarding && !discardedForwarding.forwarded
                    && !descendsFromFilePromiseComposition(operations[rejectedIndex], discardedForwarding)) {
                    throw discardedForwarding.rejectionReason;
                }
                const rejected = outcomes[rejectedIndex];
                if (rejected.status === "rejected")
                    throw rejected.reason;
            }
            if (graphSettled.some((settled, index) => !settled && outcomes[index].status === "fulfilled")) {
                throw createStructuredFileError("File operation continuation did not settle.", "Ensure File operation Promise continuations settle before the handler finishes.");
            }
            const rejectedContinuation = discardedRejections.find((node, index) => outcomes[index].status === "fulfilled" && node);
            if (rejectedContinuation)
                throw rejectedContinuation.rejectionReason;
        }
    }
    finally {
        if (state) {
            state.drainActive = false;
            releaseForwardedFilePromiseHook(state);
        }
    }
}
export async function commitPendingCurrentUserFileByteDeletes(context) {
    if (!context)
        return;
    const state = currentUserFileApiState.get(context);
    if (!state)
        return;
    releaseForwardedFilePromiseHook(state);
    state.active = false;
    currentUserFileApiState.delete(context);
    for (const file of state.pendingByteDeletes.splice(0)) {
        await removeFileVersionBestEffort(file.database, file.fileId, file.version);
    }
}
export function dropPendingCurrentUserFileByteDeletes(context) {
    const state = context ? currentUserFileApiState.get(context) : undefined;
    if (!state)
        return;
    state.active = false;
    state.pendingOperations.length = 0;
    releaseForwardedFilePromiseHook(state);
    state.pendingByteDeletes.length = 0;
    currentUserFileApiState.delete(context);
}
export function revokeCurrentUserFileApi(context) {
    const state = context ? currentUserFileApiState.get(context) : undefined;
    if (state)
        state.active = false;
}
export async function deletePrivateFile(database, auth, fileReference, credential = { kind: "session" }, deferByteRemoval, requireLiveActor = false) {
    return traceRuntimeOperation("sporades.file.delete", () => deletePrivateFileOperation(database, auth, fileReference, credential, deferByteRemoval, requireLiveActor), result => result.ok ? "success" : "denied");
}
async function deletePrivateFileOperation(database, auth, fileReference, credential = { kind: "session" }, deferByteRemoval, requireLiveActor = false) {
    const now = new Date().toISOString();
    const result = await runFileMetadataTransaction(database, async (sqlite) => {
        const transactionDatabase = { ...database, sqlite, adapter: sqlite };
        bindPostgresAclDependencyLocking(transactionDatabase, sqlite);
        if (requireLiveActor) {
            const actor = await sqlite.lockAuthUserFileAuthority(auth?.userId);
            if (!actor || actor.lifecycleStatus === "terminated" || (actor.userKind === "service" && actor.lifecycleStatus !== "active")) {
                return {
                    ok: false,
                    error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
                };
            }
        }
        const resolved = await resolveLockedAccessibleFileReference(transactionDatabase, auth, fileReference, "delete", credential);
        if (!resolved.ok)
            return {
                ok: false,
                error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
            };
        const row = resolved.row;
        if (!row) {
            return {
                ok: false,
                error: createStructuredFileError("File not found.", "Pass the id or absolute File path of a private file owned by the current user."),
            };
        }
        await sqlite.deleteFileUploadsForFile(row.ownerId, row.id);
        await sqlite.deleteFileUploadsForPath(row.path);
        await sqlite.markFileDeleted(row.id, now);
        await sqlite.revokePublicFileUrlsForFile(row.id, now);
        return {
            ok: true,
            data: { file: fileMetadataFromRow({ ...row, deletedAt: now }) },
            error: null,
            deletedFile: row,
        };
    });
    if (!result.ok) {
        return result;
    }
    if (deferByteRemoval) {
        deferByteRemoval({ fileId: result.deletedFile.id, version: result.deletedFile.version });
    }
    else {
        await removeFileVersionBestEffort(database, result.deletedFile.id, result.deletedFile.version);
    }
    return {
        ok: true,
        data: result.data,
        error: null,
    };
}
async function runFileMetadataTransaction(database, fn) {
    if (database.__transactionActive) {
        return await fn(database.adapter);
    }
    return await database.adapter.withTransaction(fn);
}
function validatePublicUrlExpiry(options) {
    const choices = [options.ttlSeconds !== undefined, options.expires !== undefined, options.noExpiry === true].filter(Boolean);
    if (choices.length !== 1) {
        return {
            ok: false,
            error: createStructuredFileError("Public file URLs require exactly one expiry choice.", "Pass exactly one of ttlSeconds, expires, or noExpiry: true."),
        };
    }
    if (options.noExpiry === true) {
        return { ok: true, expiresAt: null };
    }
    if (options.ttlSeconds !== undefined) {
        const ttlSeconds = Number(options.ttlSeconds);
        if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
            return {
                ok: false,
                error: createStructuredFileError("Invalid public file URL TTL.", "Pass a positive ttlSeconds number."),
            };
        }
        return { ok: true, expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString() };
    }
    const expiresAt = new Date(options.expires);
    if (Number.isNaN(expiresAt.getTime())) {
        return {
            ok: false,
            error: createStructuredFileError("Invalid public file URL expiry.", "Pass expires as a valid ISO date string."),
        };
    }
    return { ok: true, expiresAt: expiresAt.toISOString() };
}
export async function fileRowForOwner(database, fileId, ownerId) {
    const reference = String(fileId ?? "");
    if (isAbsoluteFilePath(reference)) {
        const resolved = await resolveLiveFileReference(database, ownerId, reference);
        return resolved.ok ? resolved.row : null;
    }
    return await database.adapter.fileRowForOwner(reference, ownerId);
}
export async function fileRowForActor(database, auth, fileReference, credential = { kind: "session" }) {
    return traceRuntimeOperation("sporades.file.authorize", () => fileRowForActorOperation(database, auth, fileReference, credential), result => result ? "success" : "denied");
}
async function fileRowForActorOperation(database, auth, fileReference, credential = { kind: "session" }) {
    const resolved = await resolveAccessibleFileReference(database, auth, fileReference, "read", credential);
    return resolved.ok ? resolved.row : null;
}
export function fileMetadataFromRow(row) {
    return {
        id: row.id,
        bucket: row.bucketName,
        size: Number(row.size),
        type: row.type,
        name: row.name,
        path: row.path,
        version: row.version,
    };
}
function fileMetadataFromUpload(upload) {
    return {
        id: upload.fileId,
        bucket: upload.bucketName,
        size: Number(upload.expectedSize),
        type: upload.type,
        name: upload.name,
        path: upload.path,
        version: upload.version,
    };
}
async function withFileUploadPathLock(path, fn) {
    const fileUploadPathLocks = (globalThis.__sporadesFileUploadPathLocks ??= new Map());
    const key = String(path);
    const previous = fileUploadPathLocks.get(key) ?? Promise.resolve();
    let release;
    const current = new Promise((resolve) => {
        release = resolve;
    });
    const next = previous.then(() => current, () => current);
    fileUploadPathLocks.set(key, next);
    try {
        await previous.catch(() => { });
        return await fn();
    }
    finally {
        release?.();
        if (fileUploadPathLocks.get(key) === next) {
            fileUploadPathLocks.delete(key);
        }
    }
}
async function resolveFileWriteTarget(database, ownerId, path, now) {
    const firstSegment = path.split("/").filter(Boolean)[0] ?? "default";
    const existingBucket = await database.adapter.findFileBucket(ownerId, firstSegment);
    const bucket = existingBucket ?? (await ensureFileBucket(database, ownerId, "default", now));
    return { bucket, path };
}
export async function ensureFileBucket(database, ownerId, name, now) {
    const existing = await database.adapter.findFileBucket(ownerId, name);
    if (existing)
        return existing;
    const bucket = { id: nodeCryptoModule.randomUUID(), ownerId, name, createdAt: now };
    try {
        await database.adapter.createFileBucket(bucket);
        return bucket;
    }
    catch (error) {
        if (!isUniqueConstraintError(error))
            throw error;
        const raced = await database.adapter.findFileBucket(ownerId, name);
        if (raced)
            return raced;
        throw error;
    }
}
export function normalizeAbsoluteFilePath(value) {
    const raw = String(value ?? "").trim();
    if (!raw.startsWith("/")) {
        throw structuredFileException("Invalid File path.", "Pass an absolute Capsule-scoped File path that starts with '/'.");
    }
    const segments = raw.split("/").filter(Boolean);
    if (segments.length === 0) {
        throw structuredFileException("Invalid File path.", "Pass an absolute Capsule-scoped File path with a file name.");
    }
    return `/${segments.join("/")}`;
}
function normalizeFileName(name, filePath) {
    const candidate = String(name ?? "").trim();
    if (candidate)
        return candidate;
    const pathName = filePath?.split("/").filter(Boolean).at(-1);
    return pathName || "upload";
}
export function isAbsoluteFilePath(value) {
    return typeof value === "string" && value.startsWith("/");
}
async function resolveLiveFileReference(database, ownerId, reference) {
    const value = String(reference ?? "");
    if (isAbsoluteFilePath(value)) {
        let path;
        try {
            path = normalizeAbsoluteFilePath(value);
        }
        catch {
            return { ok: true, row: null };
        }
        const resolved = await singleLiveFileRowByPath(database, path);
        if (resolved?.ambiguous) {
            return ambiguousFileReferenceError(value);
        }
        return { ok: true, row: resolved?.ownerId === ownerId ? resolved : null };
    }
    return { ok: true, row: await database.adapter.fileRowForOwner(value, ownerId) };
}
async function resolveAccessibleFileReference(database, auth, reference, operation, credential = { kind: "session" }) {
    const resolved = await resolvePrivilegedLiveFileReference(database, reference);
    if (!resolved.ok || !resolved.row)
        return resolved;
    if (resolved.row.ownerId === auth?.userId)
        return resolved;
    const allowed = await applyFileAcl(database, operation, resolved.row, auth, credential);
    return { ok: true, row: allowed ? resolved.row : null };
}
async function resolveLockedAccessibleFileReference(database, auth, reference, operation, credential = { kind: "session" }) {
    const resolved = await resolvePrivilegedLiveFileReference(database, reference);
    if (!resolved.ok || !resolved.row)
        return resolved;
    // Authorization and mutation must describe the same durable File version.
    // The lock is held by the surrounding metadata transaction through delete.
    const row = await database.adapter.lockFileById(resolved.row.id);
    if (!row || row.deletedAt !== null || row.status !== "uploaded") {
        return { ok: true, row: null };
    }
    if (isAbsoluteFilePath(String(reference ?? ""))) {
        let normalizedPath;
        try {
            normalizedPath = normalizeAbsoluteFilePath(String(reference));
        }
        catch {
            return { ok: true, row: null };
        }
        if (row.path !== normalizedPath)
            return { ok: true, row: null };
    }
    if (row.ownerId === auth?.userId)
        return { ok: true, row };
    const allowed = await applyFileAcl(database, operation, row, auth, credential);
    return { ok: true, row: allowed ? row : null };
}
export async function resolvePrivilegedLiveFileReference(database, reference) {
    const value = String(reference ?? "");
    if (isAbsoluteFilePath(value)) {
        let path;
        try {
            path = normalizeAbsoluteFilePath(value);
        }
        catch {
            return { ok: true, row: null };
        }
        const resolved = await singleLiveFileRowByPath(database, path);
        if (resolved?.ambiguous) {
            return ambiguousFileReferenceError(value);
        }
        return { ok: true, row: resolved };
    }
    const row = await database.adapter.selectFileById(value);
    if (!row || row.deletedAt !== null || row.status !== "uploaded") {
        return { ok: true, row: null };
    }
    return { ok: true, row };
}
function singleLiveFileRowByPath(database, path) {
    return thenIfPromise(database.adapter.selectLiveFileByPath(path), (rows) => {
        if (rows.length > 1)
            return { ambiguous: true };
        return rows[0] ?? null;
    });
}
function singleActiveFileRowByPath(database, path) {
    return thenIfPromise(database.adapter.selectActiveFileByPath(path), (rows) => {
        if (rows.length > 1)
            return { ambiguous: true };
        return rows[0] ?? null;
    });
}
function ambiguousFileReferenceError(reference) {
    return {
        ok: false,
        error: createStructuredFileError("File reference is ambiguous.", `The File reference ${reference} must resolve to exactly one live file before this operation can proceed.`),
    };
}
function structuredFileException(message, hint) {
    const error = new Error(message);
    error.hint = hint;
    return error;
}
function isUniqueConstraintError(error) {
    const text = [error?.message, error?.stdout, error?.stderr, error].map((value) => String(value ?? "")).join("\n");
    return /unique constraint|duplicate key|constraint failed/i.test(text);
}
// Both of these answer statement text carrying identifier markers, which their caller quotes
// through the dialect before emitting.
function filePathBackfillSql() {
    return ("UPDATE [sporades_files] SET [path] = CASE " +
        "WHEN (SELECT COUNT(*) FROM [sporades_files] AS [matching] " +
        "WHERE [matching].[ownerId] = [sporades_files].[ownerId] " +
        "AND [matching].[bucketName] = [sporades_files].[bucketName] " +
        "AND [matching].[name] = [sporades_files].[name] " +
        "AND [matching].[deletedAt] IS NULL " +
        "AND [matching].[status] IN ('pending', 'uploaded')) = 1 " +
        "THEN '/' || [bucketName] || '/' || [name] " +
        "ELSE '/' || [bucketName] || '/' || [id] || '/' || [name] END " +
        "WHERE [path] IS NULL OR [path] = ''");
}
function activeFilePathDedupeSql() {
    return ("UPDATE [sporades_files] SET [deletedAt] = COALESCE([deletedAt], [updatedAt]), [updatedAt] = [updatedAt] " +
        "WHERE [deletedAt] IS NULL AND [status] IN ('pending', 'uploaded') AND [id] NOT IN (" +
        "SELECT MAX([id]) FROM [sporades_files] " +
        "WHERE [deletedAt] IS NULL AND [status] IN ('pending', 'uploaded') " +
        "GROUP BY [path]" +
        ")");
}
function ensureFileUploadTargetColumns(sqlite) {
    const addedColumns = [
        ["bucketId", "TEXT"],
        ["bucketName", "TEXT"],
        ["path", "TEXT"],
        ["name", "TEXT"],
        ["type", "TEXT"],
    ];
    const statements = [
        "UPDATE [sporades_file_uploads] SET " +
            "[bucketId] = COALESCE([bucketId], (SELECT [bucketId] FROM [sporades_files] WHERE [sporades_files].[id] = [sporades_file_uploads].[fileId])), " +
            "[bucketName] = COALESCE([bucketName], (SELECT [bucketName] FROM [sporades_files] WHERE [sporades_files].[id] = [sporades_file_uploads].[fileId])), " +
            "[path] = COALESCE([path], (SELECT [path] FROM [sporades_files] WHERE [sporades_files].[id] = [sporades_file_uploads].[fileId])), " +
            "[name] = COALESCE([name], (SELECT [name] FROM [sporades_files] WHERE [sporades_files].[id] = [sporades_file_uploads].[fileId])), " +
            "[type] = COALESCE([type], (SELECT [type] FROM [sporades_files] WHERE [sporades_files].[id] = [sporades_file_uploads].[fileId])) " +
            "WHERE [path] IS NULL OR [path] = ''",
        "DELETE FROM [sporades_file_uploads] WHERE [id] NOT IN (" +
            "SELECT MAX([id]) FROM [sporades_file_uploads] GROUP BY [path]" +
            ")",
        "CREATE INDEX IF NOT EXISTS [sporades_file_uploads_path] ON [sporades_file_uploads] ([path])",
        "CREATE UNIQUE INDEX IF NOT EXISTS [sporades_file_uploads_path_unique] ON [sporades_file_uploads] ([path])",
    ];
    return chainMaybePromise([
        ...addedColumns.map(([name, type]) => () => sqlite.dialect.addMissingColumn(sqlite, "sporades_file_uploads", name, type)),
        ...statements.map((statement) => () => sqlite.exec(sqlite.dialect.sql(statement))),
    ]);
}
function ensureFileIngressColumns(sqlite) {
    const addedColumns = [
        ["leaseId", "TEXT"],
        ["state", "TEXT"],
        ["actorId", "TEXT"],
        ["authorityKind", "TEXT"],
        ["authorityId", "TEXT"],
        ["ownerId", "TEXT"],
        ["principalNamespace", "TEXT"],
        ["principalKeyDigest", "TEXT"],
        ["endpointMethod", "TEXT"],
        ["endpointPath", "TEXT"],
        ["requestKey", "TEXT"],
        ["partKey", "TEXT"],
        ["expiresAt", "TEXT"],
        ["sweepToken", "TEXT"],
    ];
    return chainMaybePromise([
        ...addedColumns.map(([name, type]) => () => sqlite.dialect.addMissingColumn(sqlite, "sporades_file_ingress", name, type)),
        () => thenIfPromise(sqlite.prepare(sqlite.dialect.sql("SELECT [key], [payload] FROM [sporades_file_ingress] WHERE [leaseId] IS NULL OR [expiresAt] IS NULL OR [authorityKind] IS NULL")).all(), (rows) => chainMaybePromise(rows.map((stored) => () => {
            let row;
            try {
                row = JSON.parse(stored.payload);
            }
            catch {
                return undefined;
            }
            const normalized = { ...row, authorityKind: row.authorityKind ?? "actor", authorityId: row.authorityId ?? `actor:${row.actorId}`, ownerId: row.ownerId ?? row.actorId };
            return sqlite.prepare(sqlite.dialect.sql("UPDATE [sporades_file_ingress] SET [leaseId]=?, [state]=?, [actorId]=?, [authorityKind]=?, [authorityId]=?, [ownerId]=?, [principalNamespace]=?, [principalKeyDigest]=?, [endpointMethod]=?, [endpointPath]=?, [requestKey]=?, [partKey]=?, [expiresAt]=?, [sweepToken]=?, [payload]=? WHERE [key]=?"))
                .run(normalized.leaseId ?? null, normalized.state ?? null, normalized.actorId ?? null, normalized.authorityKind, normalized.authorityId, normalized.ownerId, normalized.principalNamespace ?? null, normalized.principalKeyDigest ?? null, normalized.endpointMethod ?? null, normalized.endpointPath ?? null, normalized.requestKey ?? null, normalized.partKey ?? null, normalized.expiresAt ?? null, normalized.sweepToken ?? null, JSON.stringify(normalized), stored.key);
        }))),
        () => sqlite.exec(sqlite.dialect.sql("CREATE UNIQUE INDEX IF NOT EXISTS [sporades_file_ingress_lease_unique] ON [sporades_file_ingress] ([leaseId])")),
    ]);
}
export function createStructuredFileError(message, hint) {
    return { message, hint };
}
async function removeFileVersionBestEffort(database, fileId, version) {
    await traceRuntimeOperation("sporades.file.bytes.delete", () => database.fileStorage.deleteFileVersion({ fileId, version })).catch(() => { });
}
//# sourceMappingURL=file-storage-runtime.js.map