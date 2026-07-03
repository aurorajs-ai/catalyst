/**
 * Builds the per-module `BcRelationsModuleEntry` fed into
 * `upsertBcRelationsFile` (design.md D1, tasks.md §5.3/5.4) — the import
 * line, schema-map entry, and RQB v2 `defineRelations` callback block for one
 * module's `pgTable`.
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

import type { BcRelationsModuleEntry } from '../utils/relations-file.js';
import type { ModuleDefinitionSchema, Property } from './model.js';

import { toCamelCase, toKebabCase, toPascalCase } from '../utils/string-utils.js';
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

function buildRelationEntryLine(schema: ModuleDefinitionSchema, property: Property): null | string {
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
  const relationLabel = isDrizzleOneRelationOwner(property)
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
      return [
        `    ${relationLabel}: r.many.${targetKey}({`,
        `      from: r.${ownKey}.id,`,
        `      to: r.${targetKey}.${toCamelCase(relationship.key)},`,
        '    }),',
      ].join('\n');
    }

    return `    ${relationLabel}: r.many.${targetKey}(),`;
  }

  if (isDrizzleManyToManyRelation(property)) {
    const pivot = relationship.pivot!;
    const pivotKey = schemaMapKey(pivot.boundedContextName, pivot.moduleName);
    // Pivot FK columns follow the CLI's naturally-generated names:
    // `<ownModuleCamel>Id` / `<targetSingularCamel>Id`.
    const ownFk = `${toCamelCase(schema.moduleName)}Id`;
    const targetFk = `${toCamelCase(relationship.singularName ?? targetModuleName)}Id`;
    return [
      `    ${relationLabel}: r.many.${targetKey}({`,
      `      from: r.${ownKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${ownFk}),`,
      `      to: r.${targetKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${targetFk}),`,
      '    }),',
    ].join('\n');
  }

  if (isDrizzleOneRelationOwner(property)) {
    return [
      `    ${relationLabel}: r.one.${targetKey}({`,
      `      from: r.${ownKey}.${toCamelCase(property.name)},`,
      `      to: r.${targetKey}.${toCamelCase(getReferenceKey(property))},`,
      '    }),',
    ].join('\n');
  }

  if (isDrizzleOneRelationInverse(property)) {
    return `    ${relationLabel}: r.one.${targetKey}(),`;
  }

  return null;
}

/** Builds the per-module entry to upsert into the per-BC relations assembly file. */
export function buildBcRelationsModuleEntry(schema: ModuleDefinitionSchema): BcRelationsModuleEntry {
  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const symbol = tableSymbol(schema.boundedContextName, schema.moduleName);
  const mapKey = schemaMapKey(schema.boundedContextName, schema.moduleName);
  const ownKey = mapKey;

  const relationLines = getPropertiesWithRelationship(schema.aggregateProperties)
    .map((property) => buildRelationEntryLine(schema, property))
    .filter((line): line is string => line !== null);

  const relationsEntryBlock =
    relationLines.length > 0
      ? [`  ${ownKey}: {`, relationLines.join('\n'), '  },'].join('\n')
      : `  ${ownKey}: {},`;

  return {
    // Barrel import: the relations file lives under @api/<bc>/ while the
    // schema file lives under @app/<bc>/<mod>/infrastructure/drizzle/ — a
    // relative './<mod>/…' path would not resolve from there, and the module
    // barrel is the public surface anyway (HR-BARRELS-002).
    importLine: `import { ${symbol} } from '@app/${bcKebab}/${modKebab}';`,
    moduleKey: toCamelCase(schema.moduleName),
    relationsEntryBlock,
    schemaEntryLine: `  ${mapKey}: ${symbol},`,
  };
}

