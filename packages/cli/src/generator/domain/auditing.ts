import type { AuditingDeclaration, ModuleDefinitionSchema, Property } from './model.js';

import { getCustomFieldValueProperties } from './custom-field-value.js';
import { getI18nTableProperties } from './i18n-table.js';
import { getManyToManyRelationshipProperties } from './property-filters.js';
import { isMaskedReadProperty } from './property-predicates.js';

export interface EffectiveAuditing {
  excludedFields: string[];
  maskedFields: string[];
}

/**
 * The lists a generated repository declares: excluded as declared, masked as the declared list
 * united with every `secret`/`password`/`encrypted` property, minus the excluded ones, in YAML
 * property order. `undefined` when the module is not audited.
 */
export function resolveEffectiveAuditing(
  auditing: AuditingDeclaration | undefined,
  properties: Property[],
): EffectiveAuditing | undefined {
  if (!auditing?.isActive) return undefined;

  const excluded = new Set(auditing.excludedFields);
  const declared = new Set(auditing.maskedFields);

  return {
    excludedFields: [...auditing.excludedFields],
    maskedFields: properties
      .filter((p) => (declared.has(p.name) || isMaskedReadProperty(p)) && !excluded.has(p.name))
      .map((p) => p.name),
  };
}

/** The effective lists of the module's own repository. */
export function resolveModuleAuditing(schema: ModuleDefinitionSchema): EffectiveAuditing | undefined {
  return resolveEffectiveAuditing(schema.auditing, schema.aggregateProperties ?? []);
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
