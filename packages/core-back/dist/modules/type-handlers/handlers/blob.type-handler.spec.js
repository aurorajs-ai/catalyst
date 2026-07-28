"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const blob_type_handler_1 = require("./blob.type-handler");
// Registered for FOUR type keys — `blob`, `blob.tiny`, `blob.medium`, `blob.long`
// (aurora-2.0.json's `type` enum) — as ONE shared handler instance: the size
// variants only affect the eventual Postgres column width (a codegen/DDL
// concern), not the pipeline's runtime contract, which is identical for all
// four. See type-handler.mapper.ts.
describe('BlobTypeHandler', () => {
    describe('validate', () => {
        it('accepts a string (the DTO/GraphQL wire shape for a blob)', () => {
            expect(() => blob_type_handler_1.BlobTypeHandler.validate('base64-or-raw-bytes')).not.toThrow();
        });
        it('accepts a Buffer (the in-process model shape for a blob)', () => {
            expect(() => blob_type_handler_1.BlobTypeHandler.validate(Buffer.from('raw-bytes'))).not.toThrow();
        });
        it('throws on a type that is neither string nor Buffer', () => {
            expect(() => blob_type_handler_1.BlobTypeHandler.validate(12345)).toThrow(/expected string or Buffer/);
        });
        it('passes null/undefined through when nullable', () => {
            expect(() => blob_type_handler_1.BlobTypeHandler.validate(null, { nullable: true })).not.toThrow();
            expect(() => blob_type_handler_1.BlobTypeHandler.validate(undefined, { nullable: true })).not.toThrow();
        });
        it('throws on null/undefined when not nullable', () => {
            expect(() => blob_type_handler_1.BlobTypeHandler.validate(null)).toThrow(/expected string or Buffer/);
        });
    });
    describe('sanitize / format', () => {
        it('defines no sanitize transform — deliberate pass-through, binary payloads persist verbatim', () => {
            expect(blob_type_handler_1.BlobTypeHandler.sanitize).toBeUndefined();
        });
        it('defines no format transform — deliberate pass-through, binary payloads read back verbatim', () => {
            expect(blob_type_handler_1.BlobTypeHandler.format).toBeUndefined();
        });
    });
});
//# sourceMappingURL=blob.type-handler.spec.js.map