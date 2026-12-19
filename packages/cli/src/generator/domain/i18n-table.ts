/**
 * i18n `table`-strategy companion table — computed shape for
 * `i18nStrategy: 'table'` aggregates with `isI18n: true` fields (design.md
 * D1, add-i18n-table-codegen change, group 1).
 *
 * Clones the structure of `custom-field-value.ts` (satellite table computed
 * from `ModuleDefinitionSchema` rather than YAML-declared
 * `aggregateProperties`, fixed non-translatable columns + unique composite
 * index), with ONE deliberate divergence documented in design.md D1: the FK
 * columns (`<module>Id`, `langId`) are emitted WITHOUT `.references()`.
 * `custom-field-value.ts` DOES put a `.references()` constraint on its own
 * FK (see `buildCustomFieldValueColumns`) — this module must NOT copy that
 * part. Reason: soft-delete. A DB-level `ON DELETE CASCADE` never fires on a
 * logical delete (a row with `deletedAt` set is still physically present),
 * so the parent-delete cascade over the companion rows has to be done by the
 * handler (application-level), not by a DB constraint — see design.md D3/D7.
 */

import type { ModuleDefinitionSchema, Property } from './model.ts';
import type { FieldSchemaEntry } from './property-mappers.ts';

import { toCamelCase, toKebabCase, toPascalCase, toSnakeCase } from '../utils/string-utils.ts';
import { getI18nProperties } from './property-filters.ts';
import { buildFieldSchemaEntries, getPropertyDrizzleColumn } from './property-mappers.ts';

/** camelCase FK column name on the companion table pointing back at the parent row (e.g. `countryId`). */
export function getI18nTableForeignKeyName(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.moduleName)}Id`;
}

/** `<bc><Module>I18nTable` — the Drizzle pgTable const exported for the companion table. */
export function getI18nTableTableSymbol(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}I18nTable`;
}

/**
 * `<module>I18n` — the RQB v2 relation accessor name (design.md D5, group 5)
 * for the parent-row's join to its companion translations, e.g. `countryI18n`
 * for module `country`. THE SAME string is used in three places that must
 * stay in lockstep: the `defineRelations` entry registered by
 * `relations-builder.ts` (the property key under the parent module, so
 * `row.countryI18n` is what RQB attaches the joined rows under), the
 * `i18NRelation` argument passed to `CoreAddI18nConstraintService.add(...)`
 * in the read handlers, and the destructuring key the read services use to
 * flatten `row.countryI18n[0]`'s columns back onto the parent row. Mirrors
 * the legacy Sequelize alias convention (`i18nRelationship = 'countryI18n'`)
 * — no bounded-context prefix, unlike the Drizzle schema-map KEY
 * (`commonCountryI18n`), which is a different namespace.
 */
export function getI18nTableRelationLabel(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.moduleName)}I18n`;
}

/** `<bc>_<module>_i18n` — the physical Postgres table name. */
export function getI18nTableTableName(schema: ModuleDefinitionSchema): string {
  return `${toSnakeCase(schema.boundedContextName)}_${toSnakeCase(schema.moduleName)}_i18n`;
}

/** `<AggregateName>I18n` — naming root for the companion's own GraphQL type / FieldSchema target, if ever needed. */
export function getI18nTableAggregateName(schema: ModuleDefinitionSchema): string {
  return `${schema.aggregateName}I18n`;
}

/** Relative import specifier (same directory) for the parent module's own Drizzle schema file. */
export function getI18nTableParentSchemaImportSpecifier(schema: ModuleDefinitionSchema): string {
  return `./${toKebabCase(schema.boundedContextName)}-drizzle-${toKebabCase(schema.moduleName)}.schema.js`;
}

/** `<bc><Module>Table` — the parent module's own Drizzle pgTable const. */
export function getI18nTableParentTableSymbol(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}Table`;
}

/**
 * Bare (post-substitution) filenames of the `i18nStrategy: 'table'` satellite
 * templates — for `GenerateOptions.excludedFiles`, mirroring
 * `getCustomFieldValueExcludedFiles`'s contract: `isFilePathAllowed`'s
 * `endsWith` match skips them at the `generateContents` file-tree walk when
 * the aggregate is NOT `table` (or has no `isI18n` fields) — see design.md
 * D2. `generateContents` writes every file rendered from a walked template
 * directory unconditionally (gated only by `excludedFiles`/`excludedOperations`),
 * so an Eta template guarded only by an internal `<% if %>` would still be
 * written to disk as a near-empty file otherwise.
 *
 * Two satellite templates are gated together: the companion Drizzle SCHEMA
 * and the companion REPOSITORY (design.md D3, add-i18n-table-codegen group 4).
 * The repository extends `DrizzleCatalystRepository` over the companion table
 * and is injected by the create/update/delete services under `table` + i18n.
 *
 * Returns an empty array when the module DOES opt into `table` with i18n
 * fields (nothing to exclude).
 */
export function getI18nTableExcludedFiles(schema: ModuleDefinitionSchema): string[] {
  const hasI18nFields = getI18nProperties(schema.aggregateProperties ?? []).length > 0;
  if (schema.i18nStrategy === 'table' && hasI18nFields) return [];

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);

  return [
    `${bcKebab}-drizzle-${modKebab}-i18n.schema.ts`,
    `${bcKebab}-drizzle-${modKebab}-i18n.repository.ts`,
  ];
}

/**
 * The fixed, non-YAML-driven scalar property set of the companion table —
 * the same four structural columns as `custom-field-value.ts`
 * (`id`/`rowId`/FK/timestamps, minus `definitionId`/`value*`), PLUS one
 * column per `isI18n: true` property declared on the parent aggregate
 * (design.md D1: "una columna por cada campo `isI18n` (su tipo escalar, vía
 * los mappers existentes)"). Unlike `custom-field-value.ts`'s fixed set,
 * THIS list is schema-dependent because the translatable columns come from
 * the parent's own `aggregateProperties` — reused directly (not redeclared)
 * so type/length/nullability stay in lockstep with the parent's YAML.
 *
 * `deletedAt` is included (unlike `custom-field-value.ts`, which has none) —
 * the spec requires it on the companion for soft-delete parity with the
 * parent table.
 */
export function getI18nTableProperties(schema: ModuleDefinitionSchema): Property[] {
  const fkName = getI18nTableForeignKeyName(schema);
  const translatableProperties = getI18nProperties(schema.aggregateProperties ?? []);

  return [
    { name: 'id', nullable: false, type: 'id' },
    { name: 'rowId', nullable: false, type: 'bigint' },
    { name: fkName, nullable: false, type: 'id' },
    { name: 'langId', nullable: false, type: 'id' },
    ...translatableProperties,
    // `dateTime` (NOT `timestamp`): the base table declares its auditing columns
    // as `dateTime` → `timestamp(col, { mode: 'string', withTimezone: true })`,
    // and the auditing runner writes ISO date strings. `timestamp` (the Aurora
    // TYPE) maps to a `bigint` Drizzle column, which rejects those strings at
    // insert ("invalid input syntax for type bigint"). Mirror the base exactly.
    { name: 'createdAt', nullable: true, type: 'dateTime' },
    { name: 'updatedAt', nullable: true, type: 'dateTime' },
    { name: 'deletedAt', nullable: true, type: 'dateTime' },
  ];
}

/**
 * Whether the aggregate emits a companion table — the SAME predicate as
 * {@link getI18nTableExcludedFiles}. The FieldSchema template reads it to declare the parent ->
 * companion relation, so the repository's declared-relation check accepts the relation the read
 * handlers add server-side (`CoreAddI18nConstraintService`).
 */
export function hasI18nTableCompanion(schema: ModuleDefinitionSchema): boolean {
  return (
    schema.i18nStrategy === 'table' &&
    getI18nProperties(schema.aggregateProperties ?? []).length > 0
  );
}

/**
 * FieldSchema entries of the companion table, emitted as `<AggregateName>I18nFieldSchema`.
 * Scalar only: the companion's relation back to its parent has no consumer, so it stays
 * undeclared and the repository rejects any query that traverses it.
 */
export function getI18nTableFieldSchemaEntries(schema: ModuleDefinitionSchema): FieldSchemaEntry[] {
  return buildFieldSchemaEntries(getI18nTableProperties(schema), 'table');
}

export interface I18nTableColumn {
  /** Full Drizzle column-builder expression, e.g. `varchar('name', { length: 128 }).notNull()`. */
  expression: string;
  /** camelCase Drizzle object-literal key, e.g. `name`. */
  name: string;
}

/**
 * Column expressions ready for the `.eta` template loop — the fixed +
 * translatable set from {@link getI18nTableProperties}, decorated with the
 * structural pieces this table needs: the identity `rowId`, the column-level
 * PK on `id`, and NOT-NULL markers.
 *
 * DIVERGENCE FROM `custom-field-value.ts` (design.md D1, the whole point of
 * this module): the FK columns (`<module>Id`, `langId`) get `.notNull()` but
 * deliberately NEVER `.references(...)` — see the module doc comment above
 * for why. `custom-field-value.ts`'s `buildCustomFieldValueColumns` DOES
 * append `.references()` to its own FK; that line must NOT be copied here.
 */
export function buildI18nTableColumns(schema: ModuleDefinitionSchema): I18nTableColumn[] {
  const fkName = getI18nTableForeignKeyName(schema);

  return getI18nTableProperties(schema).map((prop) => {
    let expression = getPropertyDrizzleColumn(prop);

    switch (prop.name) {
      case 'id': {
        expression += '.primaryKey()';
        break;
      }

      case 'langId': {
        expression += '.notNull()';
        break;
      }

      case 'rowId': {
        expression += '.notNull().generatedByDefaultAsIdentity()';
        break;
      }

      default: {
        if (prop.name === fkName) {
          // FK to the parent row — NO `.references()` (design.md D1: soft-delete).
          expression += '.notNull()';
        } else if (prop.nullable === false) {
          expression += '.notNull()';
        }
      }
    }

    return { expression, name: prop.name };
  });
}

/**
 * Index properties for `it.gen.indexesManager` — the UNIQUE composite
 * (`<module>Id`, `langId`) that enforces one companion row per
 * (parent, language) pair (design.md D1/spec.md "Emisión de la tabla
 * companion i18n"). No plain per-column indexes here (unlike
 * `custom-field-value.ts`) — reads always go through the composite pair,
 * there is no standalone lookup by `langId` alone across the whole table.
 *
 * Relies on `indexesManager`'s qualified DEFAULT naming (no explicit
 * `indexName` override), consistent with `buildCustomFieldValueIndexProperties`.
 */
export function buildI18nTableIndexProperties(schema: ModuleDefinitionSchema): Property[] {
  const fkName = getI18nTableForeignKeyName(schema);

  return [
    {
      index: 'unique',
      indexFields: [fkName, 'langId'],
      name: `${fkName}LangIdUnique`,
      type: 'id',
    },
  ];
}
