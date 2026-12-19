/**
 * Custom-field-value satellite table — computed shape for the `hasCustomFields`
 * opt-in flag (design.md D2, add-custom-fields change, group 1).
 *
 * When a module's `.module.yaml` declares `hasCustomFields: true`, the codegen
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

import type { ModuleDefinitionSchema, Property } from './model.ts';

import { shortenIdentifier } from '../utils/code-gen.ts';
import { toCamelCase, toKebabCase, toPascalCase, toSnakeCase } from '../utils/string-utils.ts';
import { getGraphqlTypeProperty, getPropertyDrizzleColumn } from './property-mappers.ts';

/** camelCase FK column name on the value table pointing back at the parent row (e.g. `drizzleShowcaseId`). */
export function getCustomFieldValueForeignKeyName(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.moduleName)}Id`;
}

/** `<bc><Module>CustomFieldValueTable` — the Drizzle pgTable const exported for the value table. */
export function getCustomFieldValueTableSymbol(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldValueTable`;
}

/**
 * Longest table name whose derived identifiers still fit Postgres' 63-char limit: drizzle-kit
 * names the identity sequence `<table>_row_id_seq` (the longest suffix, 11 chars) and Postgres the
 * primary key `<table>_pkey`. Tables and sequences share one relation namespace, so a sequence
 * truncated onto its table's truncated name fails CREATE TABLE with `42P07`.
 */
const MAX_TABLE_NAME_LENGTH = 63 - '_row_id_seq'.length;

/**
 * `<bc>_<module>_custom_field_value` — the physical Postgres table name; a name over
 * {@link MAX_TABLE_NAME_LENGTH} is shortened with the same hash-suffix rule as the index names.
 */
export function getCustomFieldValueTableName(schema: ModuleDefinitionSchema): string {
  return shortenIdentifier(
    `${toSnakeCase(schema.boundedContextName)}_${toSnakeCase(schema.moduleName)}_custom_field_value`,
    MAX_TABLE_NAME_LENGTH,
  );
}

/** `<AggregateName>CustomFieldValue` — the GraphQL type / FieldSchema-target naming root. */
export function getCustomFieldValueAggregateName(
  schema: Pick<ModuleDefinitionSchema, 'aggregateName'>,
): string {
  return `${schema.aggregateName}CustomFieldValue`;
}

/** `<AggregateName>CustomFieldValueFieldSchema` — target symbol referenced by the parent's relation entry. */
export function getCustomFieldValueFieldSchemaSymbol(
  schema: Pick<ModuleDefinitionSchema, 'aggregateName'>,
): string {
  return `${getCustomFieldValueAggregateName(schema)}FieldSchema`;
}

/**
 * `<Bc><Module>CustomFieldValueInput` — the GraphQL/REST write-side input type for one submitted
 * value (`{ definitionId: ID!, value: JSON }`), emitted only when `hasCustomFields` is set
 * (write path, group 1 of the complete-custom-fields-capability change).
 */
export function getCustomFieldValueInputTypeSymbol(schema: ModuleDefinitionSchema): string {
  return `${toPascalCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldValueInput`;
}

/**
 * RQB v2 registry key (`db.query.<key>`) for the value table — the SAME string
 * `relations-builder.ts`'s `customFieldValueSchemaMapKey` uses as the Drizzle-relations schema-map
 * key (`r.many.<key>({...})`), since `defineRelations`'s schema-map key and the RQB query-registry
 * key are the same identifier. Parent's own `schemaMapKey` (`${camelCase(bc)}${Pascal(mod)}`) with
 * the `CustomFieldValue` suffix, e.g. `iamTagCustomFieldValue`.
 */
export function getCustomFieldValueQueryKey(schema: ModuleDefinitionSchema): string {
  return `${toCamelCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldValue`;
}

/** `<Bc>Drizzle<Module>CustomFieldValueRepository` — the per-module value repository class. */
export function getCustomFieldValueRepositorySymbol(schema: ModuleDefinitionSchema): string {
  return `${toPascalCase(schema.boundedContextName)}Drizzle${toPascalCase(schema.moduleName)}CustomFieldValueRepository`;
}

/** `<Bc><Module>CustomFieldValueService` — the per-module validation+write-plan service class. */
export function getCustomFieldValueServiceSymbol(schema: ModuleDefinitionSchema): string {
  return `${toPascalCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldValueService`;
}

/**
 * `<Bc><Module>CustomFieldEntityRegistrationProvider` — the per-module `OnApplicationBootstrap`
 * provider that registers the module's `aggregateName` in `tools`' custom-field entity registry
 * (design.md D6).
 */
export function getCustomFieldValueRegistrationProviderSymbol(schema: ModuleDefinitionSchema): string {
  return `${toPascalCase(schema.boundedContextName)}${toPascalCase(schema.moduleName)}CustomFieldEntityRegistrationProvider`;
}

/**
 * The value-column names eligible for the upsert's `ON CONFLICT DO UPDATE SET` payload — every
 * scalar column of {@link getCustomFieldValueProperties} EXCEPT the row identity (`id`, `rowId`),
 * the parent FK, `definitionId` (the conflict target itself, never rewritten), and `createdAt`
 * (never rewritten on conflict — `DrizzleRepositoryBase.executeUpsert`'s own conflict-update-set
 * builder already excludes it, this list mirrors that exclusion explicitly so the emitted
 * `conflictUpdateFields` array documents intent at the call site).
 */
export function getCustomFieldValueWritableColumnNames(schema: ModuleDefinitionSchema): string[] {
  const fkName = getCustomFieldValueForeignKeyName(schema);
  const excluded = new Set(['createdAt', 'definitionId', fkName, 'id', 'rowId']);

  return getCustomFieldValueProperties(schema)
    .map((prop) => prop.name)
    .filter((name) => !excluded.has(name));
}

/**
 * Human-readable label for the boot registration provider (design.md D6) — the module's own
 * `moduleName` (singular, e.g. `custom-fields-sample`), Title Cased. No schema field carries a
 * dedicated admin-facing label today; an operator can rename it later through the entity
 * registry's own admin screen (the registrar's `register` contract never overwrites a
 * subsequently edited label — only "ensures existence").
 */
export function getCustomFieldValueRegistrationLabel(schema: ModuleDefinitionSchema): string {
  return toKebabCase(schema.moduleName)
    .split('-')
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(' ');
}

/** Relative import specifier (same directory) for the parent module's own Drizzle schema file. */
export function getParentSchemaImportSpecifier(schema: ModuleDefinitionSchema): string {
  return `./${toKebabCase(schema.boundedContextName)}-drizzle-${toKebabCase(schema.moduleName)}.schema.js`;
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
 *
 * The stub resolver entry was REMOVED (design.md D5, group 1 task 1.3): the resolver-stub
 * template itself is deleted, `customFieldValues` is now an ordinary eager-loaded relation with no
 * dedicated field resolver — nothing left to exclude for it. Three new write-path templates joined
 * the list instead (task 1.4/1.5/1.8): the value repository, the value service, and the boot
 * registration provider.
 */
export function getCustomFieldValueExcludedFiles(schema: ModuleDefinitionSchema): string[] {
  if (schema.hasCustomFields) return [];

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);

  return [
    `${bcKebab}-drizzle-${modKebab}-custom-field-value.schema.ts`,
    `${bcKebab}-drizzle-${modKebab}-custom-field-value.repository.ts`,
    `${bcKebab}-${modKebab}-custom-field-value.service.ts`,
    `${bcKebab}-${modKebab}-custom-field-value.dto.ts`,
    `${bcKebab}-${modKebab}-custom-field-entity-registration.provider.ts`,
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
    // add-encrypted-custom-field-type, design.md D1: a dedicated ciphertext column, masked on
    // every read (encrypted type handler) and rejected in any where/order/aggregation dot-path
    // (masked-property query guard) — no index, like valueText.
    { name: 'valueEncrypted', nullable: true, type: 'encrypted' },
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
          // ON DELETE CASCADE: the parent row must stay deletable even when
          // it has custom-field values — without it Postgres rejects the
          // delete with 23503 (foreign key violation) and the request
          // surfaces as a 500.
          expression += `.notNull().references(() => ${parentTableSymbol}.id, { onDelete: 'cascade' })`;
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
 * NO explicit `indexName` overrides here — every entry relies on
 * `indexesManager`'s qualified DEFAULT (`<tableName>_<fields>`). This is a
 * consumer-parity invariant: the only real `hasCustomFields` consumer
 * (`iam/tag` in aurora-catalyst) has the default-derived names COMMITTED in
 * its live schema (`iam_tag_custom_field_value_tag_id`, `_definition_id`,
 * `_value_option_id`, `_value_option_ids`, and the unique
 * `_tag_id_definition_id`). Hardcoded overrides would RENAME those indexes on
 * the next `catalyst generate` — the drift incident the qualified-name fix
 * exists to prevent. Guarded by
 * `test/generator/domain/custom-field-value-index-parity.test.ts`.
 *
 * `tableName` embeds the module name and the FK field (`<module>Id`) embeds
 * it again, so a long module name can push the composite-unique default past
 * Postgres' 63-char cap — `indexesManager`'s own `shortenIdentifier` handles
 * that automatically (a deterministic hash-suffixed shortening of the FULL
 * name, no author action needed), so no per-consumer override exists or is
 * needed here (owner decision, T-163 addendum — see `code-gen.ts`).
 */
export function buildCustomFieldValueIndexProperties(schema: ModuleDefinitionSchema): Property[] {
  const fkName = getCustomFieldValueForeignKeyName(schema);

  return [
    { index: 'index', name: fkName, type: 'id' },
    { index: 'index', name: 'definitionId', type: 'id' },
    { index: 'index', name: 'valueOptionId', type: 'id' },
    { index: 'index', name: 'valueOptionIds', type: 'id' },
    {
      index: 'unique',
      indexFields: [fkName, 'definitionId'],
      name: `${fkName}DefinitionIdUnique`,
      type: 'id',
    },
  ];
}
