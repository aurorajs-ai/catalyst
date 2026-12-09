/** Boolean predicates for individual properties. */

import type { Property } from './model.js';

import { QUOTATION_TYPES, UNACCENT_MAP } from './config.js';

export const isRelationship = (p: Property): boolean =>
  p.type === 'relationship';

export const isOneToMany = (p: Property): boolean =>
  p.relationship?.type === 'one-to-many';

export const isManyToOne = (p: Property): boolean =>
  p.relationship?.type === 'many-to-one';

export const isManyToMany = (p: Property): boolean =>
  p.relationship?.type === 'many-to-many';

export const isOneToOne = (p: Property): boolean =>
  p.relationship?.type === 'one-to-one';

export const isPrimaryKey = (p: Property): boolean =>
  Boolean(p.primaryKey);

export const isNullable = (p: Property): boolean =>
  Boolean(p.nullable);

export const isAutoIncrement = (p: Property): boolean =>
  Boolean(p.autoIncrement);

export const isReadOnly = (p: Property): boolean =>
  Boolean(p.readOnly);

export const isCreateOnly = (p: Property): boolean =>
  Boolean(p.createOnly);

export const isI18n = (p: Property): boolean =>
  Boolean(p.isI18n);

export const isPivot = (p: Property): boolean =>
  Boolean(p.aggregateName && p.modulePath);

export const isBinary = (p: Property): boolean =>
  p.type === 'blob' || p.type === 'blob.medium' || p.type === 'blob.long';

/**
 * `secret` is masked on read (design.md D1/D3, `add-secret-property-type`) —
 * a DEDICATED predicate, deliberately NOT folded into `isAllowProperty`
 * (which also gates write-side inclusion; the write side stays unchanged for
 * a `secret` field, D5). Applied at exactly three frontend read surfaces: the
 * `<Aggregate>Fields` GraphQL fragment (own property + nested relation
 * sub-selections), list columns, and detail/create form fields.
 */
export const isSecretProperty = (p: Property): boolean => p.type === 'secret';

/**
 * `secret`, `password` OR `encrypted` — all three masked on read (`format()`
 * returns `undefined` server-side for all three: `secret` since design.md
 * D1, `password` since BR-OAUTH-APPLICATION-001, `encrypted` because its
 * stored ciphertext is recoverable only server-side). Scope extension
 * (design.md D10, approved by the user in scope review): selecting any of
 * them in a fragment/column is dead weight — the value is guaranteed absent
 * — and is the exact cause of the manual `// SECURITY password` fragment
 * trims catalogued in the consumer. Applied at the fragment, list-columns,
 * forced-nullable-SDL, and getRaw/embedded-i18n generation-refusal surfaces;
 * forms deliberately use the narrower `isSecretProperty` — a `password` or
 * `encrypted` control still needs to be writable on create/edit, so both
 * stay in the form (only `secret` is excluded there).
 */
export const isMaskedReadProperty = (p: Property): boolean =>
  p.type === 'secret' || p.type === 'password' || p.type === 'encrypted';

/**
 * How the assisted-form registry treats a property of a module that declares `hasAssistant: true`:
 * `enum` and `boolean` are the fixed-option selectors it may write, `text` and `relation` are only
 * focused, `other` is any other control (including an array of enum values).
 */
export type AssistedFieldKind = 'boolean' | 'enum' | 'other' | 'relation' | 'text';

export const getAssistedFieldKind = (p: Property): AssistedFieldKind => {
  if (p.relationship) return 'relation';
  if (p.type === 'enum') return 'enum';
  if (p.type === 'boolean') return 'boolean';
  if (p.type === 'varchar' || p.type === 'char' || p.type === 'text') return 'text';
  return 'other';
};

export const isTimezone = (p: Property): boolean => {
  if (p.applyTimezone === false) return false;
  return p.type === 'dateTime';
};

export const isUnaccent = (p: Property): boolean =>
  UNACCENT_MAP[p.type] ?? false;

export const hasQuotation = (p: Property): boolean =>
  QUOTATION_TYPES[p.type] ?? false;

/**
 * Property emits a physical `pgTable` column (successor of Sequelize's
 * `hasColumnDecorator` — property maps to a `@Column`). False only for
 * relation-only properties that have no backing column: one-to-many,
 * many-to-many, and one-to-one without an owning field.
 */
export const isDrizzleColumn = (p: Property): boolean =>
  p.relationship?.type !== 'one-to-many' &&
  p.relationship?.type !== 'many-to-many' &&
  !(p.relationship?.type === 'one-to-one' && !p.relationship.field);

/**
 * Property is the non-owning side of a one-to-one relation — no FK column on
 * this table (successor of Sequelize's `hasHasOneDecorator` / `@HasOne`).
 * In RQB v2 this becomes a `one()` relation WITHOUT `fields`/`references`.
 */
export const isDrizzleOneRelationInverse = (p: Property): boolean =>
  p.relationship?.type === 'one-to-one' && !p.relationship.field;

/**
 * Property owns the FK column and names the relation accessor — many-to-one,
 * or one-to-one with a field (successor of Sequelize's `hasBelongsToDecorator`
 * / `@BelongsTo`). In RQB v2 this becomes a `one()` relation WITH
 * `fields`/`references`.
 */
export const isDrizzleOneRelationOwner = (p: Property): boolean =>
  (p.relationship?.type === 'many-to-one' && Boolean(p.relationship.field)) ||
  (p.relationship?.type === 'one-to-one' && Boolean(p.relationship?.field));

/**
 * Property is the "many" side of a one-to-many relation (successor of
 * Sequelize's `hasHasManyDecorator` / `@HasMany`). In RQB v2 this becomes a
 * `many()` relation.
 */
export const isDrizzleManyRelation = (p: Property): boolean =>
  p.relationship?.type === 'one-to-many';

/**
 * Property is a many-to-many relation via a pivot table (successor of
 * Sequelize's `hasBelongsToManyDecorator` / `@BelongsToMany`). In RQB v2 this
 * is expressed as `many()` through the pivot table.
 */
export const isDrizzleManyToManyRelation = (p: Property): boolean =>
  p.relationship?.type === 'many-to-many';

export const hasQuotationProperty = hasQuotation;
export const isBinaryProperty = isBinary;
export const isI18nAvailableLangsProperty = (prop: Property, _aggregateProperties?: Property[]): boolean =>
  prop.name === 'availableLangs' && prop.isI18n === true;
export const isI18nRelationProperty = (_moduleNameOrProp: Property | string, propOrUndef?: Property): boolean => {
  const prop = typeof _moduleNameOrProp === 'string' ? propOrUndef! : _moduleNameOrProp;
  return prop.isI18n === true;
};

export const isManyToManyRelationshipProperty = isManyToMany;
export const isManyToOneRelationshipProperty = isManyToOne;
export const isPivotProperty = isPivot;
export const isPrimaryKeyProperty = isPrimaryKey;
export const isTimezoneProperty = isTimezone;
export const isUnaccentProperty = isUnaccent;

export {
  hasCompositePrimaryKeys,
  hasEnumProperties,
  hasI18nProperties,
  hasIndexProperties,
  hasPivotProperties,
} from './property-filters.js';

export { isAllowProperty } from './property-mappers.js';
