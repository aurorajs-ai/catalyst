import { BlobTypeHandler } from './blob.type-handler.js';

// Registered for FOUR type keys — `blob`, `blob.tiny`, `blob.medium`, `blob.long`
// (aurora-2.0.json's `type` enum) — as ONE shared handler instance: the size
// variants only affect the eventual Postgres column width (a codegen/DDL
// concern), not the pipeline's runtime contract, which is identical for all
// four. See type-handler.mapper.ts.
describe('BlobTypeHandler', () => {
  describe('validate', () => {
    it('accepts a string (the DTO/GraphQL wire shape for a blob)', () => {
      expect(() => BlobTypeHandler.validate!('base64-or-raw-bytes')).not.toThrow();
    });

    it('accepts a Buffer (the in-process model shape for a blob)', () => {
      expect(() => BlobTypeHandler.validate!(Buffer.from('raw-bytes'))).not.toThrow();
    });

    it('throws on a type that is neither string nor Buffer', () => {
      expect(() => BlobTypeHandler.validate!(12345)).toThrow(/expected string or Buffer/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => BlobTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => BlobTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('throws on null/undefined when not nullable', () => {
      expect(() => BlobTypeHandler.validate!(null)).toThrow(/expected string or Buffer/);
    });
  });

  describe('sanitize / format', () => {
    it('defines no sanitize transform — deliberate pass-through, binary payloads persist verbatim', () => {
      expect(BlobTypeHandler.sanitize).toBeUndefined();
    });

    it('defines no format transform — deliberate pass-through, binary payloads read back verbatim', () => {
      expect(BlobTypeHandler.format).toBeUndefined();
    });
  });
});
