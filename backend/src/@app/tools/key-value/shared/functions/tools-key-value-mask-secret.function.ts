import { ToolsKeyValueTypeEnum } from '@api/graphql.js';

type MaskableRow = { type?: string | null; value?: string | null };

/**
 * The API never returns the value of a SECRET key-value row: the stored ciphertext is of no use
 * to a client and, once echoed back by an edit form, ends up re-encrypted as garbage. The mask is
 * per row (not a `@Format` on the column) because `value` is a plain text column that is secret
 * only when the row's `type` is SECRET.
 *
 * Apply it ONLY to what handlers return to a transport. `ToolsKeyValueConfigService` and the
 * update handler read the raw row through the find services and need the real ciphertext.
 */
export function toolsKeyValueMaskSecret<T extends MaskableRow>(row: T): T;
export function toolsKeyValueMaskSecret<T extends MaskableRow>(
  row: T | null | undefined,
): T | null | undefined;
export function toolsKeyValueMaskSecret<T extends MaskableRow>(
  row: T | null | undefined,
): T | null | undefined {
  if (!row || row.type !== ToolsKeyValueTypeEnum.SECRET) return row;

  return { ...row, value: null };
}

export function toolsKeyValueMaskSecrets<T extends MaskableRow>(rows: T[]): T[] {
  return rows.map((row) => toolsKeyValueMaskSecret(row));
}

export function toolsKeyValueMaskSecretPagination<P extends { rows: unknown[] }>(pagination: P): P {
  return {
    ...pagination,
    rows: toolsKeyValueMaskSecrets(pagination.rows as MaskableRow[]),
  };
}
