/**
 * Builds the per-module `BcRelationsModuleEntry` fed into
 * `upsertBcRelationsFile` (design.md D1/D12, tasks.md §5.3/5.4, group 13) —
 * the barrel import (path + symbol), the schema-map property, and the
 * per-relation `{ label, expression }` pairs the AST upsert wraps into the
 * RQB v2 `defineRelations` callback's returned object literal.
 *
 * Scope decision: RQB v2 resolves `r.<key>` against the SAME schema map
 * passed to `defineRelations`. A relation whose target lives in a DIFFERENT
 * bounded context has no key in THIS BC's schema map, so no relation entry
 * is emitted for it — only the physical FK column + `.references()` (already
 * emitted by the pgTable schema template) carries that link. Same-BC
 * relations get a full `r.one()`/`r.many()` entry.
 *
 * NOTE: the exact RQB v2 method surface (`r.one.<table>({ from, to })`,
 * `r.many.<table>()`, `.through(...)` for many-to-many via a pivot) is a
 * still-moving, bleeding-edge API (design.md: "rc.4, API en movimiento").
 * This is the best-effort mapping from Aurora's relationship metadata —
 * verify the exact method names against the installed `drizzle-orm` version
 * during the group 12 sandbox regen.
 */

import type { BcRelationEntry, BcRelationsModuleEntry } from '../utils/relations-file.js';
import type { ModuleDefinitionSchema, Property } from './model.js';

import { toCamelCase, toKebabCase, toPascalCase } from '../utils/string-utils.js';
import {
  getCustomFieldValueForeignKeyName,
  getCustomFieldValueTableSymbol,
} from './custom-field-value.js';
import { getPropertiesWithRelationship } from './property-filters.js';
import { getReferenceKey } from './property-mappers.js';
import {
  isDrizzleManyRelation,
  isDrizzleManyToManyRelation,
  isDrizzleOneRelationInverse,
  isDrizzleOneRelationOwner,
} from './property-predicates.js';

function tableSymbol(boundedContextName: string, moduleName: string): string {
  return `${toCamelCase(boundedContextName)}${toPascalCase(moduleName)}Table`;
}

/**
 * Schema-map key for a module — ALSO the key `defineRelations`'s callback
 * (`r.<key>`) resolves relation targets by, so every reference (schema-map
 * entry, wrapping relations block, cross-module `r.*` access) MUST use this
 * exact same key format for a given module.
 */
function schemaMapKey(boundedContextName: string, moduleName: string): string {
  return `${toCamelCase(boundedContextName)}${toPascalCase(moduleName)}`;
}

function isSameBoundedContext(schema: ModuleDefinitionSchema, property: Property): boolean {
  return property.relationship!.modulePath.split('/')[0] === toKebabCase(schema.boundedContextName);
}

function moduleNameFromModulePath(modulePath: string): string {
  return modulePath.split('/').slice(1).join('-');
}

/**
 * Schema-map key for the `hasCustomFields` satellite value table — the
 * parent's own key with a `CustomFieldValue` suffix, e.g.
 * `iamCustomFieldsSampleCustomFieldValue`. The value table is NOT a
 * first-class generated module (no own `.aurora.yaml`), so it has no
 * `moduleNameFromModulePath`-style path of its own; this suffix is the only
 * naming convention it needs.
 */
function customFieldValueSchemaMapKey(schema: ModuleDefinitionSchema): string {
  return `${schemaMapKey(schema.boundedContextName, schema.moduleName)}CustomFieldValue`;
}

/**
 * The `customFieldValues` many relation on the PARENT module's entry
 * (design.md D2, point 2). Mirrors the same-BC one-to-many idiom above
 * (explicit `from`/`to`, no reliance on the target declaring the reverse
 * `r.one` at `defineRelations` call time) — the FK column name is always
 * known deterministically (`<module>Id`), so it never needs the "unknown at
 * this point" caveat that applies to YAML-declared relationships.
 */
function buildCustomFieldValueRelationEntry(schema: ModuleDefinitionSchema): BcRelationEntry {
  const ownKey = schemaMapKey(schema.boundedContextName, schema.moduleName);
  const valueKey = customFieldValueSchemaMapKey(schema);
  const fkName = getCustomFieldValueForeignKeyName(schema);

  return {
    expression: [
      `r.many.${valueKey}({`,
      `  from: r.${ownKey}.id,`,
      `  to: r.${valueKey}.${fkName},`,
      '})',
    ].join('\n'),
    label: 'customFieldValues',
  };
}

function buildRelationEntry(schema: ModuleDefinitionSchema, property: Property): BcRelationEntry | null {
  if (!isSameBoundedContext(schema, property)) return null;

  const relationship = property.relationship!;
  const targetModuleName = moduleNameFromModulePath(relationship.modulePath);
  const targetKey = schemaMapKey(schema.boundedContextName, targetModuleName);
  const ownKey = schemaMapKey(schema.boundedContextName, schema.moduleName);

  // The relation LABEL is the logical accessor name — the FK-owning column
  // uses `relationship.field` (e.g. `clientId` -> `client`, mirroring the
  // Sequelize @BelongsTo accessor); every other shape already carries the
  // right label on `property.name` (e.g. `applications`, `roles` — NOT
  // `getPropertyName`'s denormalized `<singular>Ids`, which names the pgTable
  // COLUMN, not the relation).
  const label = isDrizzleOneRelationOwner(property)
    ? toCamelCase(relationship.field)
    : toCamelCase(property.name);

  if (isDrizzleManyRelation(property)) {
    // RQB v2 RUNTIME requirement (verified in the F2 sandbox, rc.4): a bare
    // `r.many.<target>()` throws unless the TARGET table declares the reverse
    // `r.one` — coupling this module's entry to a sibling's regen state. The
    // schema carries the FK field (`relationship.key`), so `from`/`to` are
    // emitted explicitly and the entry stays self-contained.
    if (relationship.key) {
      // `relationship.key` names the FK column ON THE TARGET (child) table;
      // the parent side of an Aurora one-to-many is always its `id`.
      return {
        expression: [
          `r.many.${targetKey}({`,
          `  from: r.${ownKey}.id,`,
          `  to: r.${targetKey}.${toCamelCase(relationship.key)},`,
          '})',
        ].join('\n'),
        label,
      };
    }

    return { expression: `r.many.${targetKey}()`, label };
  }

  if (isDrizzleManyToManyRelation(property)) {
    const pivot = relationship.pivot!;
    const pivotKey = schemaMapKey(pivot.boundedContextName, pivot.moduleName);
    // Pivot FK columns follow the CLI's naturally-generated names:
    // `<ownModuleCamel>Id` / `<targetSingularCamel>Id`.
    const ownFk = `${toCamelCase(schema.moduleName)}Id`;
    const targetFk = `${toCamelCase(relationship.singularName ?? targetModuleName)}Id`;
    return {
      expression: [
        `r.many.${targetKey}({`,
        `  from: r.${ownKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${ownFk}),`,
        `  to: r.${targetKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${targetFk}),`,
        '})',
      ].join('\n'),
      label,
    };
  }

  if (isDrizzleOneRelationOwner(property)) {
    return {
      expression: [
        `r.one.${targetKey}({`,
        `  from: r.${ownKey}.${toCamelCase(property.name)},`,
        `  to: r.${targetKey}.${toCamelCase(getReferenceKey(property))},`,
        '})',
      ].join('\n'),
      label,
    };
  }

  if (isDrizzleOneRelationInverse(property)) {
    return { expression: `r.one.${targetKey}()`, label };
  }

  return null;
}

/** Builds the per-module entry to upsert into the per-BC relations assembly file. */
export function buildBcRelationsModuleEntry(schema: ModuleDefinitionSchema): BcRelationsModuleEntry {
  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);

  const relations = getPropertiesWithRelationship(schema.aggregateProperties)
    .map((property) => buildRelationEntry(schema, property))
    .filter((entry): entry is BcRelationEntry => entry !== null);

  if (schema.hasCustomFields) {
    relations.push(buildCustomFieldValueRelationEntry(schema));
  }

  return {
    // Barrel import (alias, not relative): even though the relations file
    // (F5 group 12.1: `@app/<bc>/<bc>.relations.ts`, BC root) and the schema
    // file (`@app/<bc>/<mod>/infrastructure/drizzle/`) now live under the
    // SAME `@app/<bc>/` tree, the module barrel is still the public surface
    // a sibling file imports from (HR-BARRELS-002) — not a reach-in relative
    // path to the module's internal `infrastructure/drizzle/` subdirectory.
    importPath: `@app/${bcKebab}/${modKebab}`,
    key: schemaMapKey(schema.boundedContextName, schema.moduleName),
    relations,
    tableSymbol: tableSymbol(schema.boundedContextName, schema.moduleName),
  };
}

/**
 * Builds the value table's OWN module entry (design.md D2, point 2 — "the
 * inverse") — registered as a SEPARATE `upsertBcRelationsFile` call, since
 * the value table is not driven by any `aggregateProperties` loop and needs
 * its own schema-map key for `r.<key>` to resolve inside the parent's
 * `customFieldValues` expression above. Returns `null` when the module has
 * not opted in — callers should skip the extra upsert entirely, never
 * upsert an empty/no-op entry (non-breaking: a module that never declares
 * `hasCustomFields` gets zero relations-file churn).
 */
export function buildCustomFieldValueRelationsModuleEntry(
  schema: ModuleDefinitionSchema,
): BcRelationsModuleEntry | null {
  if (!schema.hasCustomFields) return null;

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const ownKey = schemaMapKey(schema.boundedContextName, schema.moduleName);

  return {
    // Satellite of the parent module (design.md D2: "no separate .aurora.yaml
    // aggregate") — the value table's pgTable symbol is exported from the
    // SAME module barrel as the parent, not a barrel of its own.
    importPath: `@app/${bcKebab}/${modKebab}`,
    key: customFieldValueSchemaMapKey(schema),
    relations: [{ expression: `r.one.${ownKey}()`, label: toCamelCase(schema.moduleName) }],
    tableSymbol: getCustomFieldValueTableSymbol(schema),
  };
}
