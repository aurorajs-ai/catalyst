import type { Readable } from 'node:stream';

import type { FileStorageErrorCode } from './file-storage.error.js';

// Names of the providers a file storage can be routed to; never a library or protocol type.
export const FILE_STORAGE_PROVIDER = {
  SFTP: 'SFTP',
} as const;

export type FileStorageProvider =
  (typeof FILE_STORAGE_PROVIDER)[keyof typeof FILE_STORAGE_PROVIDER];

// What a write does when the target already exists. Explicit on every request, no default.
export const FILE_STORAGE_CONFLICT_STRATEGY = {
  FAIL: 'fail',
  OVERWRITE: 'overwrite',
} as const;

export type FileStorageConflictStrategy =
  (typeof FILE_STORAGE_CONFLICT_STRATEGY)[keyof typeof FILE_STORAGE_CONFLICT_STRATEGY];

export interface FileStorageWriteRequest {
  // Relative to the file storage root, already validated by the caller of the descriptor.
  path: string;
  content: Readable;
  onConflict: FileStorageConflictStrategy;
}

export interface FileStorageWriteResult {
  path: string;
  providerRef?: string;
}

export interface FileStorageConnectionTestResult {
  success: boolean;
  errorCode?: FileStorageErrorCode;
}

export interface FileStorageDescriptor {
  // JSON whose unedited placeholders do not pass `parse`.
  template: string;
  // The function `write` and `testConnection` run first; throws INVALID_SECRET naming the field.
  parse(secret: string): void;
  write(secret: string, request: FileStorageWriteRequest): Promise<FileStorageWriteResult>;
  // Reports an expected failure as `success: false`; never throws one.
  testConnection(secret: string): Promise<FileStorageConnectionTestResult>;
}
