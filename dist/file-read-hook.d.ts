import type { IncomingMessage, ServerResponse } from "node:http";
type LooseRecord = Record<string, any>;
type FileReadPromise = {
    status: 200 | 206 | 416;
    range: {
        start: number;
        end: number;
    } | null;
    contentLength: number;
};
/** Handler calls that may be unsettled at once, matching the observability ingress lane. */
export declare const FILE_READ_HOOK_MAX_IN_FLIGHT = 8;
export declare function createFileReadHook(database: () => LooseRecord, handler: Function, createContext: () => LooseRecord): {
    /** Start timing one admitted read. Nothing is reported unless `promised` follows. */
    begin(request: IncomingMessage, row: LooseRecord, access: "public" | "private" | "access-key"): {
        /** Call once the response head is written: reports when the response finishes or is torn down. */
        promised(response: ServerResponse, promise: FileReadPromise): void;
        /** Pipeline step. A chunk counts once the connection has accepted it and any backpressure has cleared. */
        count(source: AsyncIterable<Uint8Array>): AsyncGenerator<Uint8Array<ArrayBufferLike>, void, unknown>;
    };
};
export {};
//# sourceMappingURL=file-read-hook.d.ts.map