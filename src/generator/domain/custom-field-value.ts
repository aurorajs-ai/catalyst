/**
 * Custom-field-value satellite table — computed shape for the `hasCustomFields`
 * opt-in flag (design.md D2, add-custom-fields change, group 1).
 *
 * When a module's `.aurora.yaml` declares `hasCustomFields: true`, the codegen
 * emits a dedicated value table sibling to the parent module's own Drizzle
 * schema: `<bc>_<module>_custom_field_value`. The table is NOT driven by
 * `aggregateProperties` — its column set is fixed and identical for every
 * opted-in module, parameterized only by the parent's FK column name.
 *
 * This module centralizes that fixed column set so the `.eta` templates
 * (Drizzle schema, GraphQL SDL, FieldSchema) stay thin loops over
 * pre-computed data, consistent with the rest of the generator's
 * TS-does-the-work / Eta-just-renders split.
 */

import type { ModuleDefinitionSchema, Property } from './model.js';

import { toCamelCase, toKebabCase, toPascalCase, toSnakeCase } from '../utils/string-utils.js';
import { getGraphqlTypeProperty, getPropertyDrizzleColumn } from './property-mappers.js';

/** camelCase FK column name on the value table pointing back at the parent row (e.g. `drizzleShowcaseId`). */
export function getCustomFieldValueForeignKeyName(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.moduleName)}Id`;
}

/** `<bc><Module>CustomFieldValueTable` — the Drizzle pgTable const exported for the value table. */
export function getCustomFieldValueTableSymbol(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldValueTable`;
}

/** `<bc>_<module>_custom_field_value` — the physical Postgres table name. */
export function getCustomFieldValueTableName(schema: ModuleDefinitionSchema): string {
  return `${toSnakeCase(schema.boundedContextName)}_${toSnakeCase(schema.moduleName)}_custom_field_value`;
}

/** `<AggregateName>CustomFieldValue` — the GraphQL type / FieldSchema-target naming root. */
export function getCustomFieldValueAggregateName(schema: ModuleDefinitionSchema): string {
  return `${schema.aggregateName}CustomFieldValue`;
}

/** `<AggregateName>CustomFieldValueFieldSchema` — target symbol referenced by the parent's relation entry. */
export function getCustomFieldValueFieldSchemaSymbol(schema: ModuleDefinitionSchema): string {
  return `${getCustomFieldValueAggregateName(schema)}FieldSchema`;
}

/** Relative import specifier (same directory) for the parent module's own Drizzle schema file. */
export function getParentSchemaImportSpecifier(schema: ModuleDefinitionSchema): string {
  return `./${toKebabCase(schema.boundedContextName)}-drizzle-${toKebabCase(schema.moduleName)}.schema`;
}

/** `<bc><Module>Table` — the parent module's own Drizzle pgTable const. */
export function getParentTableSymbol(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}Table`;
}

/**
 * Bare (post-substitution) filenames of the `hasCustomFields` satellite
 * templates — for `GenerateOptions.excludedFiles`, so `isFilePathAllowed`'s
 * `endsWith` match skips them at the `generateContents` file-tree walk when
 * a module has NOT opted in. `generateContents` writes every file rendered
 * from a walked template directory unconditionally (gated only by
 * `excludedFiles`/`excludedOperations`) — an Eta template that renders to a
 * near-empty string because of an internal `<% if %>` guard is STILL
 * written to disk otherwise, which would silently create a new file for
 * every existing/future module regardless of the flag. Design.md D2:
 * "Default absent/false -> no change" — this is the file-tree-level half of
 * that contract (the string-render half is covered by
 * `getCustomFieldValueProperties` returning an unconditionally-safe shape
 * plus each template's own `<% if (it.schema.hasCustomFields) %>` guard).
 *
 * Returns an empty array when the module HAS opted in (nothing to exclude).
 */
export function getCustomFieldValueExcludedFiles(schema: ModuleDefinitionSchema): string[] {
  if (schema.hasCustomFields) return [];

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);

  return [
    `${bcKebab}-drizzle-${modKebab}-custom-field-value.schema.ts`,
    `${bcKebab}-${modKebab}-custom-field-value.resolver.ts`,
  ];
}

/**
 * The fixed, non-YAML-driven scalar property set of the value table — reused
 * to derive Drizzle columns, GraphQL fields, and the FieldSchema target
 * consistently from ONE canonical source (design.md D2, point 1).
 *
 * `relationship`/`primaryKey` metadata is intentionally omitted here — the
 * hard FK (`.references()`) and PK (`.primaryKey()`) decorations are applied
 * separately in {@link buildCustomFieldValueColumns}, since they depend on
 * the parent table symbol, which this schema-agnostic list has no reason to
 * know about.
 */
export function getCustomFieldValueProperties(schema: ModuleDefinitionSchema): Property[] {
  const fkName = getCustomFieldValueForeignKeyName(schema);

  return [
    { name: 'id', nullable: false, type: 'id' },
    { name: 'rowId', nullable: false, type: 'bigint' },
    { name: fkName, nullable: false, type: 'id' },
    { name: 'definitionId', nullable: false, type: 'id' },
    { name: 'valueText', nullable: true, type: 'text' },
    { name: 'valueNumber', nullable: true, type: 'decimal' },
    { name: 'valueDate', nullable: true, type: 'date' },
    { name: 'valueBoolean', nullable: true, type: 'boolean' },
    { name: 'valueOptionId', nullable: true, type: 'id' },
    {
      arrayOptions: { type: 'id' },
      name: 'valueOptionIds',
      nullable: true,
      type: 'array',
    },
    { name: 'createdAt', nullable: true, type: 'timestamp' },
    { name: 'updatedAt', nullable: true, type: 'timestamp' },
  ];
}

export interface CustomFieldValueColumn {
  /** Full Drizzle column-builder expression, e.g. `text('value_text')`. */
  expression: string;
  /** camelCase Drizzle object-literal key, e.g. `valueText`. */
  name: string;
}

/**
 * Column expressions ready for the `.eta` template loop — the fixed scalar
 * set from {@link getCustomFieldValueProperties}, decorated with the three
 * structural pieces only THIS table needs: the identity `rowId`, the hard FK
 * to the parent, and the column-level PK on `id`.
 */
export function buildCustomFieldValueColumns(schema: ModuleDefinitionSchema): CustomFieldValueColumn[] {
  const fkName = getCustomFieldValueForeignKeyName(schema);
  const parentTableSymbol = getParentTableSymbol(schema);

  return getCustomFieldValueProperties(schema).map((prop) => {
    let expression = getPropertyDrizzleColumn(prop);

    switch (prop.name) {
      case 'definitionId': {
        // Soft reference on purpose (design.md D2, point 1): the target is a
        // custom-field DEFINITION row owned by a different aggregate entirely
        // (dynamic, tenant-authored) — no `.references()` FK constraint.
        expression += '.notNull()';
        break;
      }

      case 'id': {
        expression += '.primaryKey()';
        break;
      }

      case 'rowId': {
        expression += '.notNull().generatedByDefaultAsIdentity()';
        break;
      }

      default: {
        if (prop.name === fkName) {
          expression += `.notNull().references(() => ${parentTableSymbol}.id)`;
        }
      }
    }

    return { expression, name: prop.name };
  });
}

export interface CustomFieldValueGraphqlField {
  /** camelCase GraphQL field name, e.g. `valueText`. */
  name: string;
  /** GraphQL SDL type reference, e.g. `GraphQLString` or `[ID!]`. NEVER-null suffixed (`!`) already applied. */
  sdlType: string;
}

/**
 * GraphQL SDL fields for the `<AggregateName>CustomFieldValue` type — reuses
 * the SAME canonical property list + the generator's existing
 * `getGraphqlTypeProperty` mapper, so the scalar/array type-name rules (e.g.
 * `valueOptionIds` → `[ID!]`) stay in lockstep with every other module's
 * GraphQL emission instead of being hand-duplicated here.
 */
export function getCustomFieldValueGraphqlFields(schema: ModuleDefinitionSchema): CustomFieldValueGraphqlField[] {
  return getCustomFieldValueProperties(schema).map((prop) => {
    const sdlType = getGraphqlTypeProperty(prop) ?? 'GraphQLString';
    return { name: prop.name, sdlType: prop.nullable === false ? `${sdlType}!` : sdlType };
  });
}

export interface CustomFieldValueFieldSchemaEntry {
  name: string;
  nullable?: boolean;
  type: string;
}

/**
 * Scalar FieldSchema entries for the value table's OWN target array
 * (`<AggregateName>CustomFieldValueFieldSchema`, design.md D2, point 5) — the
 * `target: () => ...` callback referenced by the parent's `customFieldValues`
 * relation entry so `@Format`/`@ApplySchema` recurse into value rows.
 */
export function getCustomFieldValueFieldSchemaEntries(
  schema: ModuleDefinitionSchema,
): CustomFieldValueFieldSchemaEntry[] {
  return getCustomFieldValueProperties(schema).map((prop) => ({
    name: prop.name,
    nullable: prop.nullable,
    type: prop.type,
  }));
}

/**
 * Index properties for `it.gen.indexesManager` — plain indexes on the FK,
 * `definitionId`, and the option columns used by search, plus the UNIQUE
 * composite (`<module>Id`, `definitionId`) that enforces one value row per
 * (parent, definition) pair (design.md D2, point 1).
 *
 * Every entry declares an explicit `indexName`, built from the already
 * table-qualified {@link getCustomFieldValueTableName} plus a short fixed
 * suffix, instead of relying on `indexesManager`'s auto-qualified default
 * (`<tableName>_<fields>`). Two reasons:
 *   1. `fkName` (`<module>Id`) already embeds the module name, and so does
 *      `tableName` (`<bc>_<module>_custom_field_value`) — the auto-qualified
 *      default for the FK-based entries would repeat the module name twice,
 *      pushing the composite-unique name (`tableName` + `fkName` +
 *      `definitionId`) past Postgres' 63-char limit for almost any
 *      realistically-named module (verified: 81 chars for a module named
 *      `custom-fields-sample` under `iam` — see
 *      `test/generator/handlers/custom-field-value-file-emission.test.ts`).
 *   2. `definitionId` / `valueOptionId` / `valueOptionIds` are property names
 *      shared verbatim by EVERY module opting into custom fields — the exact
 *      shape of the original bug (unqualified defaults collide across
 *      tables) would resurface across every custom-field-value satellite
 *      table if these entries went unqualified.
 */
export function buildCustomFieldValueIndexProperties(schema: ModuleDefinitionSchema): Property[] {
  const fkName = getCustomFieldValueForeignKeyName(schema);
  const tableName = getCustomFieldValueTableName(schema);

  return [
    { index: 'index', indexName: `${tableName}_parent_idx`, name: fkName, type: 'id' },
    { index: 'index', indexName: `${tableName}_definition_idx`, name: 'definitionId', type: 'id' },
    { index: 'index', indexName: `${tableName}_option_idx`, name: 'valueOptionId', type: 'id' },
    { index: 'index', indexName: `${tableName}_options_idx`, name: 'valueOptionIds', type: 'id' },
    {
      index: 'unique',
      indexFields: [fkName, 'definitionId'],
      indexName: `${tableName}_unique`,
      name: `${fkName}DefinitionIdUnique`,
      type: 'id',
    },
  ];
}
