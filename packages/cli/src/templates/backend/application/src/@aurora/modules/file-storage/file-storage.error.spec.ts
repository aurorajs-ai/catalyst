import {
  FILE_STORAGE_ERROR_CODE,
  FILE_STORAGE_ERROR_KIND,
  FileStorageError,
} from './file-storage.error.js';

describe('FileStorageError', () => {
  it.each([
    [FILE_STORAGE_ERROR_CODE.INVALID_SECRET, FILE_STORAGE_ERROR_KIND.CONFIGURATION],
    [FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS, FILE_STORAGE_ERROR_KIND.CONFIGURATION],
    [FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH, FILE_STORAGE_ERROR_KIND.CONFIGURATION],
    [FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED, FILE_STORAGE_ERROR_KIND.TRANSPORT],
    [FILE_STORAGE_ERROR_CODE.WRITE_FAILED, FILE_STORAGE_ERROR_KIND.TRANSPORT],
    [FILE_STORAGE_ERROR_CODE.TARGET_EXISTS, FILE_STORAGE_ERROR_KIND.CONFLICT],
  ] as const)('derives the kind of %s as %s', (code, kind) => {
    const error = new FileStorageError(code, 'message');

    expect(error.code).toBe(code);
    expect(error.kind).toBe(kind);
  });

  it('declares exactly the six agreed codes', () => {
    expect(Object.keys(FILE_STORAGE_ERROR_CODE).sort()).toEqual([
      'CONNECTION_FAILED',
      'HOST_KEY_MISMATCH',
      'INVALID_CREDENTIALS',
      'INVALID_SECRET',
      'TARGET_EXISTS',
      'WRITE_FAILED',
    ]);
  });

  it('is an Error carrying its message and a stable name', () => {
    const error = new FileStorageError(FILE_STORAGE_ERROR_CODE.WRITE_FAILED, 'The write failed');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('The write failed');
    expect(error.name).toBe('FileStorageError');
  });
});
