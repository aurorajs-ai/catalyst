import { BadRequestException } from '@nestjs/common';

import { storageAccountAssertPublicFileReference } from './storage-account-assert-public-file-reference.function.js';

describe('storageAccountAssertPublicFileReference', () => {
  const reference = { filename: 'a.pdf', relativePathSegments: ['documents'] };

  it("rejects a reference with visibility 'private'", () => {
    expect(() =>
      storageAccountAssertPublicFileReference({ ...reference, visibility: 'private' }),
    ).toThrow(BadRequestException);
  });

  it("accepts a reference with visibility 'public' or absent", () => {
    expect(() =>
      storageAccountAssertPublicFileReference({ ...reference, visibility: 'public' }),
    ).not.toThrow();
    expect(() => storageAccountAssertPublicFileReference(reference)).not.toThrow();
  });
});
