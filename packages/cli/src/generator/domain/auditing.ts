import type { AuditingDeclaration, ModuleDefinitionSchema, Property } from './model.ts';

import { getCustomFieldValueProperties } from './custom-field-value.ts';
import { buildI18nEmbeddedColumns, isEmbeddedI18n } from './i18n-embedded.ts';
import { getI18nTableProperties } from './i18n-table.ts';
import { getManyToManyRelationshipProperties } from './property-filters.ts';
import { isMaskedReadProperty } from './property-predicates.ts';

export interface EffectiveAuditing {
  excludedFields: string[];
  maskedFields: string[];
}

/**
 * The lists a generated repository declares: excluded as declared, masked as the declared list
 * united with every `secret`/`password`/`encrypted` property, minus the excluded ones, in YAML
 * property order. `undefined` when the module is not audited.
 *
 * Both lists hold the keys of the stored row, which the agent compares: `columnKeysOf` maps a
 * property to them (its own name unless the property is stored under other columns).
 */
export function resolveEffectiveAuditing(
  auditing: AuditingDeclaration | undefined,
  properties: Property[],
  columnKeysOf: (property: Property) => string[] = (property) => [property.name],
): EffectiveAuditing | undefined {
  if (!auditing?.isActive) return undefined;

  const excluded = new Set(auditing.excludedFields);
  const declared = new Set(auditing.maskedFields);
  const keysOf = (name: string): string[] => {
    const property = properties.find((p) => p.name === name);
    return property ? columnKeysOf(property) : [name];
  };

  return {
    excludedFields: auditing.excludedFields.flatMap((name) => keysOf(name)),
    maskedFields: properties
      .filter((p) => (declared.has(p.name) || isMaskedReadProperty(p)) && !excluded.has(p.name))
      .flatMap((p) => columnKeysOf(p)),
  };
}

/**
 * The effective lists of the module's own repository. An embedded i18n property is stored as its
 * translated-value map and its search text, so both columns stand for it.
 */
export function resolveModuleAuditing(schema: ModuleDefinitionSchema): EffectiveAuditing | undefined {
  const properties = schema.aggregateProperties ?? [];
  const embedded = isEmbeddedI18n(properties.some((p) => p.isI18n), schema.i18nStrategy);

  return resolveEffectiveAuditing(schema.auditing, properties, (property) => {
    if (!embedded || !property.isI18n) return [property.name];
    const { i18nName, searchTextName } = buildI18nEmbeddedColumns(property.name);
    return [i18nName, searchTextName];
  });
}

/** The module's declaration evaluated over the columns of its i18n `table` companion. */
export function resolveI18nCompanionAuditing(schema: ModuleDefinitionSchema): EffectiveAuditing | undefined {
  return resolveEffectiveAuditing(schema.auditing, getI18nTableProperties(schema));
}

/** The module's declaration evaluated over the columns of its custom-field value table. */
export function resolveCustomFieldValueAuditing(schema: ModuleDefinitionSchema): EffectiveAuditing | undefined {
  return resolveEffectiveAuditing(schema.auditing, getCustomFieldValueProperties(schema));
}

export interface AuditedPivot {
  auditing: EffectiveAuditing;
  /** The many-to-many property that owns the pivot. */
  property: Property;
}

/** The many-to-many pivots of the module that declare `auditing.isActive: true`. */
export function getAuditedPivots(schema: ModuleDefinitionSchema): AuditedPivot[] {
  return getManyToManyRelationshipProperties(schema.aggregateProperties ?? []).flatMap((property) => {
    const pivot = property.relationship?.pivot;
    const auditing = pivot && resolveEffectiveAuditing(pivot.auditing, pivot.aggregateProperties);

    return auditing ? [{ auditing, property }] : [];
  });
}
