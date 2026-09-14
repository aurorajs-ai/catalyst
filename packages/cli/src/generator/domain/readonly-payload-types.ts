/**
 * Internal service payload types for aggregates that declare at least one
 * `readOnly: true` property (non-editable-field-codegen, design.md D5/D6/D7).
 *
 * Two layers protect a readonly field (design.md D13): the public write
 * contract (DTOs, GraphQL inputs) excludes it, and the generated
 * `*.field-schema.ts` entry (see `property-mappers.ts::makeScalarEntry`)
 * arms the runtime rejection in `sanitizeRecord`. Excluding the field from
 * the public input ALSO removes it from the TS types `@api/graphql` derives
 * from the SDL — so the generated write SERVICES (which the backend's own
 * lifecycle cascades call directly, bypassing the runtime rejection per
 * design.md D16) lose the type they need to keep writing the field in the
 * SAME write as everything else. This module computes that wider, service-only
 * type: the public input intersected with the readonly properties as
 * OPTIONAL members, typed as their aggregate type (the SDL-derived enum type
 * for an enum property, per design.md D6 — a string-enum member is not
 * assignable to a literal union, and the call sites pass `Enum.MEMBER`).
 */

import type { ModuleDefinitionSchema, Property } from './model.js';

import { toKebabCase, toPascalCase } from '../utils/string-utils.js';
import { getDtoType, getPropertyName } from './property-mappers.js';
import { isReadOnly, isRelationship } from './property-predicates.js';

export type ReadonlyPayloadSchema = Pick<
  ModuleDefinitionSchema,
  'aggregateProperties' | 'boundedContextName' | 'moduleName' | 'moduleNames'
>;

/**
 * The `readOnly: true` properties of an aggregate, in declaration order —
 * EXCLUDING `relationship`-typed properties (the canonical many-to-many
 * shape, `PROPERTY_TYPE.RELATIONSHIP`). `DTO_TYPES` has no `relationship`
 * key, so `getDtoType` throws for one; more fundamentally, there is no
 * validated use case for a readonly many-to-many, and its payload shape
 * would be `<singular>Ids: string[]` (the write-key sibling entry), not a
 * scalar the create/update intersection can express — so it is filtered out
 * here rather than mapped.
 */
export function getReadonlyProperties(properties: Property[] = []): Property[] {
  return properties.filter(
    (property) => isReadOnly(property) && !isRelationship(property),
  );
}

/**
 * Whether the aggregate declares at least one `readOnly: true` property
 * eligible for the internal payload intersection — mirrors
 * `getReadonlyProperties`'s relationship exclusion, so a readonly
 * many-to-many alone does not trigger emission of the payload-types file.
 */
export function hasReadonlyProperties(properties: Property[] = []): boolean {
  return getReadonlyProperties(properties).length > 0;
}

/**
 * TS type for a readonly property inside the internal payload type.
 *
 * `enum` uses the SDL-derived enum symbol (`<Bc><Mod><Prop>Enum`, imported
 * from `@api/graphql` — design.md D6), matching the exact naming the
 * `.graphql.eta` template already uses for the `enum <Bc><Mod><Prop>Enum {`
 * block. Every other type reuses `getDtoType`, the same TS-primitive mapper
 * the generated DTOs already use for their own fields.
 */
export function getReadonlyPayloadFieldType(
  property: Property,
  schema: Pick<ReadonlyPayloadSchema, 'boundedContextName' | 'moduleName'>,
): string {
  if (property.type === 'enum') {
    return `${toPascalCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}${toPascalCase(property.name)}Enum`;
  }

  return getDtoType(property);
}

/** `<name, type>` pairs for every readonly property, ready for template emission. */
export function getReadonlyPayloadFields(
  schema: ReadonlyPayloadSchema,
): Array<{ name: string; type: string }> {
  return getReadonlyProperties(schema.aggregateProperties ?? []).map((property) => ({
    name: getPropertyName(property),
    type: getReadonlyPayloadFieldType(property, schema),
  }));
}

/** `<Bc>Create<Module>Payload` — shared by the create and upsert services. */
export function getCreatePayloadTypeName(schema: ReadonlyPayloadSchema): string {
  return `${toPascalCase(schema.boundedContextName)}Create${toPascalCase(schema.moduleName)}Payload`;
}

/** `<Bc>Update<Module>ByIdPayload` — the update-by-id service. */
export function getUpdateByIdPayloadTypeName(schema: ReadonlyPayloadSchema): string {
  return `${toPascalCase(schema.boundedContextName)}Update${toPascalCase(schema.moduleName)}ByIdPayload`;
}

/** `<Bc>Update<Modules>Payload` — shared by the bulk-update and update-and-increment services. */
export function getUpdatePayloadTypeName(schema: ReadonlyPayloadSchema): string {
  return `${toPascalCase(schema.boundedContextName)}Update${toPascalCase(schema.moduleNames)}Payload`;
}

/** `<bc>-<module>.payload-types` — the emitted file's base name (no extension). */
export function getReadonlyPayloadTypesFileBaseName(schema: ReadonlyPayloadSchema): string {
  return `${toKebabCase(schema.boundedContextName)}-${toKebabCase(schema.moduleName)}.payload-types`;
}

/**
 * `excludedFiles` entry for the payload-types file — mirrors the
 * `getI18nTableExcludedFiles`/`getCustomFieldValueExcludedFiles` pattern
 * (design.md D5, tasks.md §3.7): `generateContents` writes every file a
 * walked template directory produces UNCONDITIONALLY (gated only by
 * `excludedFiles`/`excludedOperations`), so an aggregate with no `readonly`
 * property must exclude the file explicitly or it is written as a
 * near-empty stub. Returns `[]` (nothing to exclude) when the aggregate DOES
 * declare at least one readonly property.
 */
export function getReadonlyPayloadTypesExcludedFiles(schema: ReadonlyPayloadSchema): string[] {
  if (hasReadonlyProperties(schema.aggregateProperties ?? [])) return [];

  return [`${getReadonlyPayloadTypesFileBaseName(schema)}.ts`];
}
