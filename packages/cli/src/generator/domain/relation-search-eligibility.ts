/**
 * Defect F (harden-generator-emission-contract, design.md D12): a relation
 * column's search box and filter UI build a bare `iLike` predicate — Postgres
 * has no `<type> ~~* text` operator for anything but a text-shaped column
 * (`42883`). `access-token.columns.ts`'s `refreshToken.id` column hit this
 * exactly (`uuid ~~* unknown`) and was hand-fixed by dropping
 * `searchable`/`filterable`.
 *
 * ONE shared predicate for all three relation branches the columns template
 * emits (FK owner, HasOne navigation, many-to-many) — never three copies.
 */

const TEXT_SHAPED_PROPERTY_TYPES = new Set([
  'char',
  'password',
  'secret',
  'text',
  'varchar',
]);

/** `varchar`/`text`/`char` and the masked-on-read text clones (`secret`/`password`). */
export function isTextShapedPropertyType(type?: string): boolean {
  return Boolean(type) && TEXT_SHAPED_PROPERTY_TYPES.has(type as string);
}

/** Human-readable SQL type noun for the "NOT searchable/filterable" comment. */
const NON_TEXT_SQL_TYPE_NOUNS: Partial<Record<string, string>> = {
  bigint: 'bigint',
  blob: 'bytea',
  boolean: 'boolean',
  date: 'date',
  dateTime: 'timestamp',
  decimal: 'numeric',
  enum: 'enum',
  float: 'real',
  id: 'uuid',
  int: 'integer',
  json: 'json',
  jsonb: 'jsonb',
  smallint: 'smallint',
  timestamp: 'bigint',
};

/** Falls back to the raw Aurora type name when no SQL noun is mapped. */
export function toNonTextSqlTypeNoun(type?: string): string {
  if (!type) return 'unknown';
  return NON_TEXT_SQL_TYPE_NOUNS[type] ?? type;
}
