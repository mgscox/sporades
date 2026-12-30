import type { IncomingMessage } from "node:http";
type LooseRecord = Record<string, any>;
type RuntimeConfig = LooseRecord;
type RuntimeEnv = Record<string, string | undefined>;
type FileByteRange = {
    start: number;
    end: number;
};
export declare function createRuntimeFileStorageAdapter({ config, databasePath, serviceEnv }: {
    config?: RuntimeConfig;
    databasePath: string;
    serviceEnv?: RuntimeEnv;
}): Promise<{
    engine: string;
    endpoint: string;
    bucket: string;
    region: string;
    namespace: string;
    objectKeyPrefix: string;
    writeFileVersion({ fileId, version, bytes }: {
        fileId: string;
        version: string | number;
        bytes: Uint8Array | Buffer | string;
    }): Promise<void>;
    readFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<Buffer<ArrayBufferLike>>;
    statFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<{
        size: number;
    }>;
    openFileVersionStream({ fileId, version, range }: {
        fileId: string;
        version: string | number;
        range?: FileByteRange;
    }): Promise<IncomingMessage>;
    deleteFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<void>;
    checkHealth(): Promise<{
        ok: boolean;
        adapter: string;
    }>;
    close(): void;
} | {
    engine: string;
    storagePath: string;
    writeFileVersion({ fileId, version, bytes }: {
        fileId: string;
        version: string | number;
        bytes: Uint8Array | Buffer | string;
    }): Promise<void>;
    readFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<NonSharedBuffer>;
    statFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<{
        size: number;
    }>;
    openFileVersionStream({ fileId, version, range }: {
        fileId: string;
        version: string | number;
        range?: FileByteRange;
    }): Promise<import("fs").ReadStream>;
    deleteFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<void>;
    checkHealth(): Promise<{
        ok: boolean;
    }>;
    close(): void;
}>;
export declare function createLocalFileStorageAdapter({ storagePath }: {
    storagePath: string;
}): {
    engine: string;
    storagePath: string;
    writeFileVersion({ fileId, version, bytes }: {
        fileId: string;
        version: string | number;
        bytes: Uint8Array | Buffer | string;
    }): Promise<void>;
    readFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<NonSharedBuffer>;
    statFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<{
        size: number;
    }>;
    openFileVersionStream({ fileId, version, range }: {
        fileId: string;
        version: string | number;
        range?: FileByteRange;
    }): Promise<import("fs").ReadStream>;
    deleteFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<void>;
    checkHealth(): Promise<{
        ok: boolean;
    }>;
    close(): void;
};
export declare function createS3CompatibleFileStorageAdapter({ endpoint, bucket, region, accessKey, secretKey, namespace, }: {
    endpoint: string;
    bucket: string;
    region: string;
    accessKey: string;
    secretKey: string;
    namespace: string;
}): {
    engine: string;
    endpoint: string;
    bucket: string;
    region: string;
    namespace: string;
    objectKeyPrefix: string;
    writeFileVersion({ fileId, version, bytes }: {
        fileId: string;
        version: string | number;
        bytes: Uint8Array | Buffer | string;
    }): Promise<void>;
    readFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<Buffer<ArrayBufferLike>>;
    statFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<{
        size: number;
    }>;
    openFileVersionStream({ fileId, version, range }: {
        fileId: string;
        version: string | number;
        range?: FileByteRange;
    }): Promise<IncomingMessage>;
    deleteFileVersion({ fileId, version }: {
        fileId: string;
        version: string | number;
    }): Promise<void>;
    checkHealth(): Promise<{
        ok: boolean;
        adapter: string;
    }>;
    close(): void;
};
export declare function checkRuntimeFileStorage(database: LooseRecord): Promise<any>;
export declare function createFileStorageTables(sqlite: LooseRecord): any;
export declare function contentTypeForFile(type: any): string;
export declare function createPendingFileUpload(database: LooseRecord, auth: LooseRecord, message: LooseRecord): Promise<any>;
export declare function completePendingFileUpload(database: LooseRecord, uploadId: string, request: any, websocketHub?: any): Promise<{
    ok: boolean;
    data: {
        file: {
            id: any;
            bucket: any;
            size: number;
            type: any;
            name: any;
            path: any;
            version: any;
        };
    };
    error: any;
} | {
    ok: boolean;
    data: null;
    error: {
        message: string;
        hint: string;
    } | {
        code?: any;
        message: any;
        hint: any;
    };
}>;
export declare function getPrivateFileUrl(database: any, auth: LooseRecord, fileReference: any): Promise<any>;
export declare function createPublicFileUrl(database: LooseRecord, auth: LooseRecord, fileReference: any, options?: LooseRecord): Promise<any>;
export declare function revokePublicFileUrl(database: LooseRecord, auth: LooseRecord, publicUrlId: any): Promise<{
    ok: boolean;
    error: {
        message: string;
        hint: string;
    };
    data?: undefined;
} | {
    ok: boolean;
    data: {
        publicUrl: {
            id: any;
            revokedAt: string;
        };
    };
    error: any;
}>;
export declare function bindCurrentUserFileDeleteState(context: LooseRecord, sourceContext?: LooseRecord): void;
export declare function createCurrentUserFileApi(database: LooseRecord, contextGetter: () => LooseRecord, options?: LooseRecord): Readonly<{
    delete(fileReference: any): Promise<any>;
}>;
export declare function drainCurrentUserFileOperations(context: LooseRecord | undefined): Promise<void>;
export declare function commitPendingCurrentUserFileByteDeletes(context: LooseRecord | undefined): Promise<void>;
export declare function dropPendingCurrentUserFileByteDeletes(context: LooseRecord | undefined): void;
export declare function revokeCurrentUserFileApi(context: LooseRecord | undefined): void;
export declare function deletePrivateFile(database: LooseRecord, auth: LooseRecord, fileReference: any, credential?: LooseRecord, deferByteRemoval?: (file: Readonly<{
    fileId: string;
    version: string;
}>) => void, requireLiveActor?: boolean): Promise<any>;
export declare function fileRowForOwner(database: LooseRecord, fileId: string, ownerId: any): Promise<any>;
export declare function fileRowForActor(database: LooseRecord, auth: LooseRecord, fileReference: any, credential?: LooseRecord): Promise<any>;
export declare function fileMetadataFromRow(row: LooseRecord): {
    id: any;
    bucket: any;
    size: number;
    type: any;
    name: any;
    path: any;
    version: any;
};
export declare function ensureFileBucket(database: LooseRecord, ownerId: any, name: string, now: any): Promise<any>;
export declare function normalizeAbsoluteFilePath(value: string): string;
export declare function isAbsoluteFilePath(value: string): boolean;
export declare function resolvePrivilegedLiveFileReference(database: LooseRecord, reference: any): Promise<{
    ok: boolean;
    error: {
        message: string;
        hint: string;
    };
} | {
    ok: boolean;
    row: any;
}>;
export declare function createStructuredFileError(message: string, hint: string): {
    message: string;
    hint: string;
};
export {};
//# sourceMappingURL=file-storage-runtime.d.ts.map