import { StorageAccountFileManagerFileUploadedInput } from '@app/storage-account/file-manager/index.js';
import { Readable } from 'node:stream';

// This repo has no `@types/multer` installed (verified: no `@types/multer` in
// any lockfile-resolved store), so the ambient `Express.Multer.File` type does
// not exist here. `FileInterceptor`/`FilesInterceptor` still hand a memory
// file with this exact runtime shape regardless of ambient typings, so a
// local duck-typed interface is used instead of the (unavailable) global type.
export interface StorageAccountMulterFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

// The parsed shape of the multipart `payload` text field for a SINGLE upload
// (bulk correlates an array of these by index with `files[]`). Mirrors the
// domain `StorageAccountFileManagerFileUploadedInput` MINUS the GraphQL-only
// `file: Upload` field (D6/task 2.1) — not run through `ValidationPipe`
// because multipart text parts are never auto-deserialized; the controller
// `JSON.parse`s this shape explicitly.
export interface StorageAccountUploadFilePayload {
  id: string;
  relativePathSegments: string[];
  containerName?: string;
}

// ACL: the multer-sourced analog of `storageAccountMapResolverFileWithStream`.
// Wraps the in-memory multer buffer as a `Readable` and assembles the domain
// upload input, so `StorageAccountFileManagerService.uploadFile` never has to
// know whether the bytes arrived via GraphQL's `Upload` scalar or REST
// multipart (D4).
export function storageAccountMapMulterFileWithStream(
  file: StorageAccountMulterFile,
  payload: StorageAccountUploadFilePayload,
): StorageAccountFileManagerFileUploadedInput {
  return {
    id: payload.id,
    file: {
      stream: Readable.from(file.buffer),
      filename: file.originalname,
      mimetype: file.mimetype,
    },
    relativePathSegments: payload.relativePathSegments,
    containerName: payload.containerName ?? undefined,
  };
}
