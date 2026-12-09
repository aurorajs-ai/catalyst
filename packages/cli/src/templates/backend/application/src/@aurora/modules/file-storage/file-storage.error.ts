export const FILE_STORAGE_ERROR_KIND = {
  CONFIGURATION: 'CONFIGURATION',
  TRANSPORT: 'TRANSPORT',
  CONFLICT: 'CONFLICT',
} as const;

export type FileStorageErrorKind =
  (typeof FILE_STORAGE_ERROR_KIND)[keyof typeof FILE_STORAGE_ERROR_KIND];

export const FILE_STORAGE_ERROR_CODE = {
  INVALID_SECRET: 'INVALID_SECRET',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  HOST_KEY_MISMATCH: 'HOST_KEY_MISMATCH',
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  WRITE_FAILED: 'WRITE_FAILED',
  TARGET_EXISTS: 'TARGET_EXISTS',
} as const;

export type FileStorageErrorCode =
  (typeof FILE_STORAGE_ERROR_CODE)[keyof typeof FILE_STORAGE_ERROR_CODE];

// Total over the codes: a code added without its kind fails type checking.
const KIND_OF_CODE: Record<FileStorageErrorCode, FileStorageErrorKind> = {
  [FILE_STORAGE_ERROR_CODE.INVALID_SECRET]: FILE_STORAGE_ERROR_KIND.CONFIGURATION,
  [FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS]: FILE_STORAGE_ERROR_KIND.CONFIGURATION,
  [FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH]: FILE_STORAGE_ERROR_KIND.CONFIGURATION,
  [FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED]: FILE_STORAGE_ERROR_KIND.TRANSPORT,
  [FILE_STORAGE_ERROR_CODE.WRITE_FAILED]: FILE_STORAGE_ERROR_KIND.TRANSPORT,
  [FILE_STORAGE_ERROR_CODE.TARGET_EXISTS]: FILE_STORAGE_ERROR_KIND.CONFLICT,
};

/**
 * The single failure type of the file storage port. The kind follows from the code, so the two can
 * never disagree. The message may name a field, never a secret value, host key or library text.
 */
export class FileStorageError extends Error {
  readonly kind: FileStorageErrorKind;

  constructor(
    readonly code: FileStorageErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'FileStorageError';
    this.kind = KIND_OF_CODE[code];
  }
}
