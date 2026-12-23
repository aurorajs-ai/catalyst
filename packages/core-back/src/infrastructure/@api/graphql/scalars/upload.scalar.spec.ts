import Upload from 'graphql-upload/Upload.mjs';
import { describe, expect, it } from 'vitest';
import { UploadScalar } from './upload.scalar.js';

// GraphQL calls these methods synchronously: a returned promise counts as a valid value, so each
// rejection must be a synchronous throw.
describe('UploadScalar', () => {
  it('parses an upload to the promise of its file', () => {
    const upload = new Upload();

    expect(new UploadScalar().parseValue(upload)).toBe(upload.promise);
  });

  it.each([['plain text'], [7], [{ filename: 'a.txt' }], [null]])(
    'rejects %j, which is not an upload',
    (value) => {
      expect(() => new UploadScalar().parseValue(value)).toThrow('Upload value invalid.');
    },
  );

  it('rejects an inline literal', () => {
    expect(() => new UploadScalar().parseLiteral({ kind: 'StringValue', value: 'a' })).toThrow(
      'Upload literal unsupported.',
    );
  });

  it('rejects serialization', () => {
    expect(() => new UploadScalar().serialize('a')).toThrow('Upload serialization unsupported.');
  });
});
