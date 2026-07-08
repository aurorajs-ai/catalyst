import type { Readable } from 'node:stream';

// Naming strategy for the stored filename. `uuid` (default) stores the file as
// `<id><extension>`; `filename` stores it under the (base-name-only) origin
// filename. Kept as a const map so the union has a single source of truth.
export const STORAGE_ACCOUNT_FILENAME_FORMAT = {
  UUID: 'uuid',
  FILENAME: 'filename',
} as const;

export type StorageAccountFilenameFormat =
  (typeof STORAGE_ACCOUNT_FILENAME_FORMAT)[keyof typeof STORAGE_ACCOUNT_FILENAME_FORMAT];

export interface StorageAccountFileManagerUploadProps {
  filenameFormat?: StorageAccountFilenameFormat;
}

// Descriptor of a stored file. This is the shape consumers persist (e.g. a
// `file` jsonb column). The legacy `isCropable` / `hasCreateLibrary` /
// `library` / `libraryId` / `libraryFilename` fields are deliberately absent.
export interface StorageAccountFileManagerFile {
  id: string;
  originFilename: string;
  filename: string;
  mimetype: string;
  extension: string;
  relativePathSegments: string[];
  containerName?: string;
  width?: number;
  height?: number;
  size?: number;
  url?: string;
  isUploaded: boolean;
  meta?: Record<string, unknown>;
}

// Reference to an already-stored file, used by copy/delete/read operations.
export interface StorageAccountFileManagerFileInput {
  filename: string;
  relativePathSegments: string[];
  containerName?: string;
}

// The resolved upload payload: a readable stream plus its origin metadata. The
// GraphQL Upload resolver mapping (later slice) resolves the Upload promise
// into this shape before handing it to the file manager.
export interface StorageAccountFileManagerUploadedFile {
  stream: Readable;
  filename: string;
  mimetype: string;
}

export interface StorageAccountFileManagerFileUploadedInput {
  id: string;
  file: StorageAccountFileManagerUploadedFile;
  relativePathSegments: string[];
  containerName?: string;
}

export interface StorageAccountFileManagerBase64 {
  base64: string;
}
