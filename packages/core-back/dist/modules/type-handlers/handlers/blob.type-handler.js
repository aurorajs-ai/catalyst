"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlobTypeHandler = void 0;
/**
 * Deliberate pass-through handler for `blob` / `blob.tiny` / `blob.medium` /
 * `blob.long` (aurora-2.0.json `type` enum — the size variants only affect
 * the Postgres column width at codegen/DDL time, not this pipeline's runtime
 * contract). Registered so these four types are no longer UNREGISTERED
 * (retire-encrypted-type-and-fail-fast-unknown-types) — before this handler
 * existed, a schema declaring any of them would trip the new fail-fast guard
 * even though they are legal, zero-usage-today vocabulary.
 *
 * `validate` only enforces the minimal shape the wire actually carries
 * (`string` over GraphQL/DTO — see `JAVASCRIPT_TYPES.blob` in
 * aurora-catalyst-cli's config.ts — or `Buffer` once resolved server-side).
 * Deliberately NO `sanitize`/`format`: a binary payload persists and reads
 * back byte-for-byte untouched, unlike `varchar` (trimmed) or `password`
 * (hashed).
 */
exports.BlobTypeHandler = {
    validate(value, options) {
        if (options?.nullable && (value === null || value === undefined))
            return;
        if (typeof value !== 'string' && !Buffer.isBuffer(value)) {
            throw new Error(`${options?.fieldName ?? 'Field'}: expected string or Buffer, got ${typeof value}`);
        }
    },
};
//# sourceMappingURL=blob.type-handler.js.map