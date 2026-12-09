import type {
  FileStorageConnectionTestResult,
  FileStorageWriteRequest,
  FileStorageWriteResult,
} from '@aurora/modules/file-storage/index.js';

// What the caller sends and gets back, named for the port. No secret, credential or connection type
// appears: the caller passes only the file storage id.
export type ToolsFileStorageWriteRequest = FileStorageWriteRequest;
export type ToolsFileStorageWriteResult = FileStorageWriteResult;
export type ToolsFileStorageConnectionTestResult = FileStorageConnectionTestResult;

/**
 * Port contract of the `tools/file-storage` catalog, in supplier territory and consumer-agnostic.
 * Write-only: no folder operation, listing, read or delete. Expected failures reject with
 * `FileStorageError` (re-exported by the barrel); an unknown id rejects with the translated
 * file-storage-not-found error; a path that is not relative is a caller bug (a plain `Error`).
 */
export interface IToolsFileStorageWriter {
  write(
    fileStorageId: string,
    request: ToolsFileStorageWriteRequest,
  ): Promise<ToolsFileStorageWriteResult>;

  /** Writes a probe, records the outcome in the file storage status and answers; never throws an expected failure. */
  testConnection(fileStorageId: string): Promise<ToolsFileStorageConnectionTestResult>;
}
