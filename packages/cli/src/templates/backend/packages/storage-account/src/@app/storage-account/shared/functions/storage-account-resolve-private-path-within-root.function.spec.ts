import { BadRequestException } from '@nestjs/common';
import { join } from 'node:path';

import { storageAccountResolvePrivatePathWithinRoot } from '@app/storage-account/shared/index.js';

const PRIVATE_PATH_ENV_KEY = 'STORAGE_ACCOUNT_PRIVATE_PATH';

describe('storageAccountResolvePrivatePathWithinRoot', () => {
  const privateRootName = `.tmp-storage-private-root-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const privateRootAbsolute = join(process.cwd(), privateRootName);

  const snapshot = { privatePath: process.env[PRIVATE_PATH_ENV_KEY] };

  beforeEach(() => {
    process.env[PRIVATE_PATH_ENV_KEY] = privateRootName;
  });

  afterAll(() => {
    if (snapshot.privatePath === undefined) delete process.env[PRIVATE_PATH_ENV_KEY];
    else process.env[PRIVATE_PATH_ENV_KEY] = snapshot.privatePath;
  });

  it('returns the absolute path for a valid segments + filename input', () => {
    const result = storageAccountResolvePrivatePathWithinRoot(['documents'], 'invoice.pdf');

    expect(result).toBe(join(privateRootAbsolute, 'documents', 'invoice.pdf'));
  });

  it('returns the absolute DIRECTORY path when filename is omitted', () => {
    const result = storageAccountResolvePrivatePathWithinRoot(['documents']);

    expect(result).toBe(join(privateRootAbsolute, 'documents'));
  });

  it('rejects a `..` segment (path traversal)', () => {
    expect(() => storageAccountResolvePrivatePathWithinRoot(['..', 'etc'], 'passwd')).toThrow(
      BadRequestException,
    );
  });

  it('rejects a `..` filename (path traversal)', () => {
    expect(() => storageAccountResolvePrivatePathWithinRoot(['documents'], '..')).toThrow(
      BadRequestException,
    );
  });

  it('rejects an absolute-path segment', () => {
    expect(() => storageAccountResolvePrivatePathWithinRoot(['/etc'], 'passwd')).toThrow(
      BadRequestException,
    );
  });

  it('rejects a null-byte in the filename', () => {
    expect(() =>
      storageAccountResolvePrivatePathWithinRoot(['documents'], 'invoice\0.pdf'),
    ).toThrow(BadRequestException);
  });

  it('rejects a segment with an embedded path separator', () => {
    expect(() => storageAccountResolvePrivatePathWithinRoot(['documents/evil'], 'a.pdf')).toThrow(
      BadRequestException,
    );
  });

  it('rejects relativePathSegments that are not an array', () => {
    const notAnArray: unknown = 'documents';

    expect(() =>
      storageAccountResolvePrivatePathWithinRoot(notAnArray as string[], 'a.pdf'),
    ).toThrow(BadRequestException);
  });

  it('fails closed when STORAGE_ACCOUNT_PRIVATE_PATH is unset', () => {
    delete process.env[PRIVATE_PATH_ENV_KEY];

    expect(() => storageAccountResolvePrivatePathWithinRoot(['documents'], 'a.pdf')).toThrow(
      BadRequestException,
    );
  });

  it('fails closed when STORAGE_ACCOUNT_PRIVATE_PATH is blank', () => {
    process.env[PRIVATE_PATH_ENV_KEY] = '';

    expect(() => storageAccountResolvePrivatePathWithinRoot(['documents'], 'a.pdf')).toThrow(
      BadRequestException,
    );
  });
});
