import { FieldSchema } from '../shared/type-handler.types';
/**
 * Pure function: format a record for output (apply timezone, mask data, etc.).
 * Used by @Format decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested sub-trees
 * using the thunked target schema. The input record is serialized once at
 * the root call to strip ORM internals; recursion operates in-place on the
 * already-plain sub-trees (no re-cloning).
 */
export declare function formatRecord(record: Record<string, unknown>, schema: FieldSchema[], timezone?: string): Record<string, unknown>;
//# sourceMappingURL=format-record.functions.d.ts.map