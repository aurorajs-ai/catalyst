/**
 * Boolean predicates for individual properties.
 * Each function takes a single Property and returns a boolean.
 */

import type { Property } from './model.js';

import { QUOTATION_TYPES, UNACCENT_MAP } from './config.js';

// ─── Type Checks ────────────────────────────────────────────────────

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

export const isReadonly = (p: Property): boolean =>
  Boolean(p.readonly);

export const isI18n = (p: Property): boolean =>
  Boolean(p.isI18n);

export const isPivot = (p: Property): boolean =>
  Boolean(p.aggregateName && p.modulePath);

export const isBinary = (p: Property): boolean =>
  p.type === 'blob' || p.type === 'blob.medium' || p.type === 'blob.long';

export const isTimezone = (p: Property): boolean => {
  if (p.applyTimezone === false) return false;
  return p.type === 'timestamp';
};

export const isUnaccent = (p: Property): boolean =>
  UNACCENT_MAP[p.type] ?? false;

export const hasQuotation = (p: Property): boolean =>
  QUOTATION_TYPES[p.type] ?? false;

// ─── ORM Decorator Checks ──────────────────────────────────────────

/** Property maps to a @Column in Sequelize. */
export const hasColumnDecorator = (p: Property): boolean =>
  p.relationship?.type !== 'one-to-many' &&
  p.relationship?.type !== 'many-to-many' &&
  !(p.relationship?.type === 'one-to-one' && !p.relationship.field);

/** Property maps to a @HasOne decorator. */
export const hasHasOneDecorator = (p: Property): boolean =>
  p.relationship?.type === 'one-to-one' && !p.relationship.field;

/** Property maps to a @BelongsTo decorator. */
export const hasBelongsToDecorator = (p: Property): boolean =>
  (p.relationship?.type === 'many-to-one' && Boolean(p.relationship.field)) ||
  (p.relationship?.type === 'one-to-one' && Boolean(p.relationship?.field));

/** Property maps to a @HasMany decorator. */
export const hasHasManyDecorator = (p: Property): boolean =>
  p.relationship?.type === 'one-to-many';

/** Property maps to a @BelongsToMany decorator. */
export const hasBelongsToManyDecorator = (p: Property): boolean =>
  p.relationship?.type === 'many-to-many';

// ─── Single-property aliases (suffixed with "Property") ─────────────

export const hasBelongsToDecoratorProperty = hasBelongsToDecorator;
export const hasBelongsToManyDecoratorProperty = hasBelongsToManyDecorator;
export const hasColumnDecoratorProperty = hasColumnDecorator;
export const hasHasManyDecoratorProperty = hasHasManyDecorator;
export const hasHasOneDecoratorProperty = hasHasOneDecorator;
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

// ─── Cross-namespace re-exports ─────────────────────────────────────

export {
  hasBelongsToDecoratorProperties,
  hasBelongsToManyDecoratorProperties,
  hasCompositePrimaryKeys,
  hasEnumProperties,
  hasForeignKeyDecoratorProperties,
  hasHasManyDecoratorProperties,
  hasHasOneDecoratorProperties,
  hasI18nProperties,
  hasIndexProperties,
  hasPivotProperties,
} from './property-filters.js';

// ─── Array-level aliases (suffixed with "Properties") ───────────────

export { isAllowProperty } from './property-mappers.js';
