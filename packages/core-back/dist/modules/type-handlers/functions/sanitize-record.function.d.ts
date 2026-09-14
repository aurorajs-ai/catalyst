import { FieldSchema, StructuredHandlerError } from '../shared/type-handler.types';
/**
 * The write operation `sanitizeRecord` is enforcing against. Absent ⇒
 * `'create'`, which is byte-for-byte the behavior of every schema generated
 * before this option existed (add-create-only-property-semantics, design D3).
 */
export declare const SANITIZE_OPERATION: {
    readonly CREATE: "create";
    readonly UPDATE: "update";
};
export type SanitizeOperation = (typeof SANITIZE_OPERATION)[keyof typeof SANITIZE_OPERATION];
/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by @Sanitize decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested payloads
 * using the thunked target schema. Errors accumulate across the whole tree
 * and are thrown as a single BadRequestException at the root call.
 *
 * `errorSink` mixes plain strings (15/16 handlers — unchanged) with
 * `StructuredHandlerError` objects (enforce-required-many-to-many-relationships,
 * design.md D3 — currently `ArrayTypeHandler`'s `rules.minLength` violation and its
 * null/undefined element rejection, reject-null-elements-in-array-columns).
 * Additive/backward-compatible: existing consumers that only ever saw strings
 * still see strings from every handler except the new one.
 *
 * `assertSchemaCoverage` runs first and independently of `payload`: a field
 * whose declared `type` has no entry in `typeHandlers` is a SERVER
 * CONFIGURATION error (schema/registry drift, e.g. the retired `encrypted`),
 * never the caller's fault — so it throws `InternalServerErrorException`
 * (500) immediately, outside `errorSink`, rather than accumulating alongside
 * per-record `BadRequestException` (400) validation failures below
 * (retire-encrypted-type-and-fail-fast-unknown-types).
 */
export declare function sanitizeRecord(payload: Record<string, unknown>, schema: FieldSchema[], timezone?: string, pathPrefix?: string, errorSink?: (string | StructuredHandlerError)[], operation?: SanitizeOperation): Record<string, unknown>;
//# sourceMappingURL=sanitize-record.function.d.ts.map