import { BadRequestException } from '@nestjs/common';

import { storageAccountAssertSafePathSegment } from './storage-account-assert-safe-path-segment.function.js';

describe('storageAccountAssertSafePathSegment', () => {
  it.each([
    ['..', 'traversal'],
    ['.', 'dot segment'],
    ['', 'empty segment'],
    ['   ', 'blank segment'],
    ['a/b', 'forward slash'],
    ['a\\b', 'backslash'],
    ['..\\private', 'backslash traversal'],
    ['C:evil', 'drive letter'],
    ['bad\0name', 'null byte'],
  ])('rejects %j (%s)', (value) => {
    expect(() => storageAccountAssertSafePathSegment(value, 'segment')).toThrow(
      BadRequestException,
    );
  });

  it('rejects a non-string value', () => {
    expect(() => storageAccountAssertSafePathSegment(42, 'segment')).toThrow(BadRequestException);
  });

  it.each(['documents', 'invoice.pdf', 'a..b', '.hidden'])('accepts the bare name %j', (value) => {
    expect(() => storageAccountAssertSafePathSegment(value, 'segment')).not.toThrow();
  });
});
