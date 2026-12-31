// The Capsule-declared `files.afterRead` hook: what app code is told about a File read response
// after the runtime has finished with it. The two File routes in `http-runtime.ts` report here; this
// module owns the event, its redaction, and the bound on handler calls.
//
// Everything runs off the response path. The routes attach an observer and never await it, and no
// failure in here, in the handler or in the log may reach a response.
import { finished } from "node:stream";
import { aclStorageMetadataFromFileRow } from "./acl-runtime.js";
import { trustedClientAddress } from "./client-address.js";
import { isSensitiveLogKey } from "./runtime-log-policy.js";
/** Handler calls that may be unsettled at once, matching the observability ingress lane. */
export const FILE_READ_HOOK_MAX_IN_FLIGHT = 8;
export function createFileReadHook(database, handler, createContext) {
    let inFlight = 0;
    let saturated = false;
    let context;
    const warn = (event, message, data) => {
        try {
            void Promise.resolve(database().log?.emit?.({ category: "platform", event, level: "warn", message, data })).catch(() => { });
        }
        catch {
            // A best-effort log must not turn into an unhandled failure.
        }
    };
    const invoke = async (event) => {
        try {
            await handler(event, context ??= createContext());
        }
        catch (error) {
            warn("file.read_hook.failed", "File read hook failed.", { fileId: event.file.id, code: error?.code ?? null, message: error?.message ?? String(error) });
        }
        finally {
            inFlight -= 1;
            // Rearm only once drained, so sustained load at the bound logs one episode rather than many.
            if (inFlight === 0)
                saturated = false;
        }
    };
    const dispatch = (buildEvent) => {
        if (inFlight >= FILE_READ_HOOK_MAX_IN_FLIGHT) {
            if (!saturated)
                warn("file.read_hook.saturated", "File read hook is at its concurrency bound; events are being dropped.", { maxInFlight: FILE_READ_HOOK_MAX_IN_FLIGHT });
            saturated = true;
            return;
        }
        const event = buildEvent();
        inFlight += 1;
        // A new turn, so synchronous handler work never runs inside the response's own completion.
        setImmediate(() => { void invoke(event); });
    };
    return {
        /** Start timing one admitted read. Nothing is reported unless `promised` follows. */
        begin(request, row, access) {
            const startedAt = new Date().toISOString();
            const started = performance.now();
            let bytesSent = 0;
            return {
                /** Call once the response head is written: reports when the response finishes or is torn down. */
                promised(response, promise) {
                    finished(response, (error) => {
                        try {
                            dispatch(() => fileReadEvent({
                                file: aclStorageMetadataFromFileRow(row),
                                access,
                                request: fileReadRequest(database(), request),
                                response: { ...promise, range: promise.range && { ...promise.range }, bytesSent, completed: !error },
                                startedAt,
                                durationMs: Math.round(performance.now() - started),
                            }));
                        }
                        catch (failure) {
                            warn("file.read_hook.failed", "File read hook failed.", { fileId: row.id, code: failure?.code ?? null, message: failure?.message ?? String(failure) });
                        }
                    });
                },
                /** Pipeline step. A chunk counts once the connection has accepted it and any backpressure has cleared. */
                async *count(source) {
                    for await (const chunk of source) {
                        yield chunk;
                        bytesSent += chunk.length;
                    }
                },
            };
        },
    };
}
function fileReadRequest(database, request) {
    const clientAddress = trustedClientAddress(database, request);
    return {
        method: request.method,
        headers: Object.fromEntries(Object.entries(request.headers)
            .filter(([name, value]) => value !== undefined && !carriesCredential(name.toLowerCase()))
            .map(([name, value]) => [name.toLowerCase(), Array.isArray(value) ? value.join(", ") : value])),
        ...(clientAddress ? { clientAddress } : {}),
    };
}
/** Every `x-sporades-*` header is runtime-owned: sessions, connection tokens, probes and the proxy's address proof. */
function carriesCredential(name) {
    return name.startsWith("x-sporades-") || isSensitiveLogKey(name) || /(^|-)(?:auth|api-?key|access-?key|jwt)(-|$)/.test(name);
}
function fileReadEvent(event) {
    for (const part of [event.file, event.request.headers, event.request, event.response.range, event.response])
        Object.freeze(part);
    return Object.freeze(event);
}
//# sourceMappingURL=file-read-hook.js.map