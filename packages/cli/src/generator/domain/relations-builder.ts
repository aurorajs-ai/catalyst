/**
 * Builds the per-module `BcRelationsModuleEntry` fed into
 * `upsertBcRelationsFile` (design.md D1/D12, tasks.md §5.3/5.4, group 13) —
 * the barrel import (path + symbol), the schema-map property, and the
 * per-relation `{ label, expression }` pairs the AST upsert wraps into the
 * RQB v2 `defineRelations` callback's returned object literal.
 *
 * UPDATED (`generate-cross-bc-drizzle-relations`, tasks.md group 2 — this
 * measurement superseded the one below): a property whose
 * `relationship.modulePath` names another bounded context now ALSO gets a
 * full entry, tagged `isCrossBc: true` on {@link BcRelationEntry}. The
 * former "scope decision" — drop it at source, physical FK column only — was
 * the very defect this change closes (proposal.md "Why": 16 of 30 declared
 * cross-BC references only resolved because a human hand-wrote the missing
 * entry elsewhere; 2 failed at runtime). Every cross-BC entry carries an
 * EXPLICIT `from`/`to` (never a bare accessor, even where the same-BC path
 * below tolerates one) — see design.md D1/D3 and the `isDrizzleManyRelation`
 * branch's cross-BC guard — because it cannot rely on the target module's
 * relations file declaring the reverse `r.one`, and the target may not even
 * be generated yet (tasks.md group 4, resolution gate).
 *
 * A cross-BC entry does NOT belong in the per-BC `<bc>.relations.ts` file
 * this module's function feeds: that file's `defineRelations(<bc>Schema,
 * ...)` is scoped to the bounded context's OWN schema map and cannot address
 * a foreign table (design.md Context — the reason a merged assembly point
 * exists at all). `isCrossBc` is exactly the signal
 * `code-writer.ts::declareBackSchemaInBcRelations` filters on to keep
 * cross-BC entries out of that file. That same method then routes them to
 * the merged assembly point's own upsert (tasks.md group 3) through the
 * bidirectional generation trigger (tasks.md group 5,
 * `resolveAndUpsertCrossBcRelations` over
 * `selectRelevantCrossBcCandidates`) — wired, not pending.
 *
 * NOTE: the exact RQB v2 method surface (`r.one.<table>({ from, to })`,
 * `r.many.<table>()`, `.through(...)` for many-to-many via a pivot) is a
 * still-moving, bleeding-edge API (design.md: "rc.4, API en movimiento").
 * This is the best-effort mapping from Aurora's relationship metadata —
 * verify the exact method names against the installed `drizzle-orm` version
 * during the group 12 sandbox regen.
 */

import type { BcRelationEntry, BcRelationsModuleEntry } from '../utils/relations-file.js';
import type { ModuleDefinitionSchema, Property, RelationshipPivot } from './model.js';

import { toCamelCase, toKebabCase, toPascalCase } from '../utils/string-utils.js';
import {
  getCustomFieldValueForeignKeyName,
  getCustomFieldValueTableSymbol,
} from './custom-field-value.js';
import {
  getI18nTableForeignKeyName,
  getI18nTableRelationLabel,
  getI18nTableTableSymbol,
} from './i18n-table.js';
import { getPropertiesWithRelationship, hasI18nProperties } from './property-filters.js';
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

/**
 * `<module>` half of a `relationship.modulePath`, in the SAME shape the
 * generator's own relation-building resolves it to a file/schema-map key:
 * every segment after the bounded context is joined with '-' (e.g.
 * `iam/user/profile` -> `user-profile`), not just the second segment. The
 * authoring-time gate (`schema-loader.ts::assertRelationshipModulePathsExist`)
 * imports this instead of re-deriving its own 2-segment split, so a
 * multi-segment modulePath resolves to the SAME file both places check.
 */
export function moduleNameFromModulePath(modulePath: string): string {
  return modulePath.split('/').slice(1).join('-');
}

/** `<bc>/<module>` path of a schema, in the same kebab-case shape `relationship.modulePath` uses. */
function modulePathOf(schema: ModuleDefinitionSchema): string {
  return `${toKebabCase(schema.boundedContextName)}/${toKebabCase(schema.moduleName)}`;
}

/**
 * The two FK columns of a many-to-many pivot, read off the PIVOT's own
 * declared `aggregateProperties`: a pivot column IS a declared property, and
 * the property whose `relationship.modulePath` names a side is that side's
 * foreign key. Returns `null` per side when the pivot declares nothing that
 * matches, leaving the caller to fall back.
 *
 * Matching is by `modulePath` rather than declaration order WHENEVER the two
 * sides differ — measured
 * (`cliter/production-planning/production-order-position.aurora.yaml`): that
 * pivot declares the TARGET's `accountId` first and the owner's
 * `productionOrderPositionId` second, so an order-based rule would swap them.
 *
 * KNOWN LIMIT, stated rather than implied: a SELF-REFERENCING many-to-many
 * points both FKs at the SAME module, so both predicates match the same set
 * and the split degenerates to declaration order — own takes the first, target
 * the second. Direction is then a guess: a pivot declaring `childId` before
 * `parentId` inverts the relation, and because both sides emit
 * `r.<key>.id.through(...)`, nothing downstream can notice. `singularName`
 * would be the only per-relation disambiguator for that shape, and it is a
 * presentation name, so it is not one either. No `cliter/**` pivot is
 * self-referencing today (all 12 many-to-many declarations target a different
 * module), so this is a latent limit, not a live defect — measured by both
 * judges of `generate-cross-bc-drizzle-relations`, and left unresolved on
 * purpose because there is no correct answer available at this point.
 */
function findPivotForeignKeys(
  pivot: RelationshipPivot,
  ownModulePath: string,
  targetModulePath: string,
): { own: null | string; target: null | string } {
  const properties = pivot.aggregateProperties ?? [];
  const own = properties.find((property) => property.relationship?.modulePath === ownModulePath);
  const target = properties.find(
    (property) => property.relationship?.modulePath === targetModulePath && property !== own,
  );

  return {
    own: own ? toCamelCase(own.name) : null,
    target: target ? toCamelCase(target.name) : null,
  };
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
 * Schema-map key for the `i18nStrategy: 'table'` companion table — same
 * naming family as {@link customFieldValueSchemaMapKey} (the parent's own
 * key with an `I18n` suffix, e.g. `commonCountryI18n`). NOT the same string
 * as the relation LABEL ({@link getI18nTableRelationLabel}, e.g.
 * `countryI18n`, no bc prefix) — the schema-map key is how `r.<key>` resolves
 * the companion TABLE inside `defineRelations`; the label is the property
 * name the relation is registered under (and what RQB attaches the joined
 * rows as, e.g. `row.countryI18n`).
 */
function i18nTableSchemaMapKey(schema: ModuleDefinitionSchema): string {
  return `${schemaMapKey(schema.boundedContextName, schema.moduleName)}I18n`;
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

/**
 * The `<module>I18n` many relation on the PARENT module's entry (design.md
 * D5, add-i18n-table-codegen change, group 5) — clone of
 * {@link buildCustomFieldValueRelationEntry}'s shape (explicit `from`/`to`,
 * same-BC satellite table), but for the i18n companion. Both entries carry a
 * REAL query here — the `[]` stub design.md's Risks section warns about
 * belongs to a DIFFERENT artifact (the GraphQL field-resolver for
 * `customFieldValues`, which has no read-side handler yet), not to this
 * Drizzle relations-file registration, which `buildCustomFieldValueRelationEntry`
 * itself already does for real (explicit `from: r.<ownKey>.id` /
 * `to: r.<valueKey>.<fk>`).
 */
function buildI18nTableRelationEntry(schema: ModuleDefinitionSchema): BcRelationEntry {
  const ownKey = schemaMapKey(schema.boundedContextName, schema.moduleName);
  const i18nKey = i18nTableSchemaMapKey(schema);
  const fkName = getI18nTableForeignKeyName(schema);

  return {
    expression: [
      `r.many.${i18nKey}({`,
      `  from: r.${ownKey}.id,`,
      `  to: r.${i18nKey}.${fkName},`,
      '})',
    ].join('\n'),
    label: getI18nTableRelationLabel(schema),
  };
}

function buildRelationEntry(schema: ModuleDefinitionSchema, property: Property): BcRelationEntry | null {
  const relationship = property.relationship!;
  const crossBc = !isSameBoundedContext(schema, property);

  const targetModuleName = moduleNameFromModulePath(relationship.modulePath);
  // The target's schema-map key is namespaced by the TARGET's own bounded
  // context, taken from `relationship.modulePath` itself — not from the
  // declaring module's BC. For a same-BC relation these are the same string
  // by definition of `isSameBoundedContext`, so this is a behaviour-
  // preserving fix as well as what makes the cross-BC case resolve to the
  // right table symbol (e.g. `oAuthApplication`, not a nonexistent
  // `hubApplication`).
  const targetBoundedContextKebab = relationship.modulePath.split('/')[0];
  const targetKey = schemaMapKey(targetBoundedContextKebab, targetModuleName);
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
        isCrossBc: crossBc,
        label,
      };
    }

    // Cross-BC entries MUST be self-contained (design.md D1/D3,
    // specs/backend-module-generator/spec.md "a cross-BC many-relation gets
    // an entry": explicit from/to, never a bare accessor) — the fallback
    // below relies on the TARGET module declaring the reverse `r.one`,
    // which a cross-BC target is not guaranteed to do (it may not even be
    // generated yet, tasks.md group 4). Without `relationship.key` there is
    // no FK column to build that pair from, so fail loudly at generation
    // time rather than emit an entry the spec forbids.
    if (crossBc) {
      throw new Error(
        `Cross-bounded-context one-to-many relation '${schema.moduleName}.${property.name}' -> '${relationship.modulePath}' has no relationship.key: a cross-BC many-relation entry must carry an explicit from/to pair and cannot fall back to a bare accessor. Declare 'key' on the relationship in the YAML.`,
      );
    }

    return { expression: `r.many.${targetKey}()`, isCrossBc: crossBc, label };
  }

  if (isDrizzleManyToManyRelation(property)) {
    const pivot = relationship.pivot!;
    const pivotKey = schemaMapKey(pivot.boundedContextName, pivot.moduleName);
    // Both pivot FK columns come from the PIVOT ITSELF — its declared
    // properties ARE its columns. Measured defect
    // (`cliter/reporting/report.aurora.yaml`): `report.favorites` declares
    // `singularName: favorite` while the pivot's columns are `reportId` and
    // `accountId`; deriving the target FK from `singularName` emitted
    // `through(r.reportingReportFavorite.favoriteId)`, a column that does not
    // exist. `singularName` is a presentation name and was never evidence
    // about a column.
    const pivotForeignKeys = findPivotForeignKeys(pivot, modulePathOf(schema), relationship.modulePath);
    // FALLBACK — only for a pivot that declares NO matching property (an
    // `aggregateProperties: []` pivot, as several test fixtures and any
    // future YAML that omits the columns would be). It reproduces the CLI's
    // naturally-generated names, and it is a GUESS on the target side: it is
    // right only while `singularName` happens to equal the target module
    // name. There is no better information available at that point.
    const ownFk = pivotForeignKeys.own ?? `${toCamelCase(schema.moduleName)}Id`;
    const targetFk =
      pivotForeignKeys.target ?? `${toCamelCase(relationship.singularName ?? targetModuleName)}Id`;
    return {
      expression: [
        `r.many.${targetKey}({`,
        `  from: r.${ownKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${ownFk}),`,
        `  to: r.${targetKey}.${toCamelCase(getReferenceKey(property))}.through(r.${pivotKey}.${targetFk}),`,
        '})',
      ].join('\n'),
      isCrossBc: crossBc,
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
      isCrossBc: crossBc,
      label,
    };
  }

  if (isDrizzleOneRelationInverse(property)) {
    // Same reasoning as the cross-BC one-to-many branch above, and the same
    // answer: the inverse side of a one-to-one owns no FK column (that is what
    // `!relationship.field` MEANS), so there is nothing to build an explicit
    // from/to pair out of, and a bare accessor resolves only if the TARGET
    // declares the reverse `r.one` — which a target in another bounded
    // context is not guaranteed to do, and may not even exist yet. Emitting
    // one would violate the spec's "always explicit from/to" MUST silently,
    // so fail loudly instead. No YAML in `cliter/` reaches this today: every
    // declared cross-BC one-to-one and many-to-one carries `field`.
    if (crossBc) {
      throw new Error(
        `Cross-bounded-context one-to-one inverse relation '${schema.moduleName}.${property.name}' -> '${relationship.modulePath}' owns no foreign key: a cross-BC entry must carry an explicit from/to pair and cannot fall back to a bare accessor. Declare the relation from the side that owns the foreign key instead.`,
      );
    }

    return { expression: `r.one.${targetKey}()`, isCrossBc: crossBc, label };
  }

  return null;
}

/**
 * One declared cross-BC relation, paired with the OWNER and TARGET identity
 * a resolution/upsert step (tasks.md groups 4-5) needs — never re-derives
 * `relationship.modulePath` parsing itself.
 */
export interface CrossBcRelationCandidate {
  /** Camel-cased owner bounded-context name, e.g. `hub` — feeds `<bc>Relations` in the union override. */
  ownerBoundedContextCamelCase: string;
  /** Kebab-case owner bounded-context name, e.g. `hub` — for matching against the module being generated. */
  ownerBoundedContextKebab: string;
  /** Schema-map key of the owner module, e.g. `hubApp`. */
  ownerKey: string;
  /** Kebab-case owner module name, e.g. `app`. */
  ownerModuleKebab: string;
  /** The relation itself — `isCrossBc` is always `true` here. */
  relation: BcRelationEntry;
  /** Kebab-case target bounded-context name, parsed from `relationship.modulePath`. */
  targetBoundedContextKebab: string;
  /** Kebab-case target module name, parsed from `relationship.modulePath`. */
  targetModuleKebab: string;
}

/**
 * Builds every cross-BC relation candidate declared on `schema` (design.md
 * D3, tasks.md group 4/5) — the slice of `buildBcRelationsModuleEntry`'s
 * output tagged `isCrossBc`, each paired with its target's parsed
 * bounded-context/module identity so a resolution step can check
 * `isModuleGenerated` without re-parsing `relationship.modulePath`.
 *
 * Scoped to ONE schema, same as `buildBcRelationsModuleEntry` — a caller
 * walking every declared YAML (the project-wide scan, tasks.md 5.2) calls
 * this once per schema, INCLUDING once per many-to-many pivot's own
 * pseudo-schema (`buildPivotSchema(pivot)`), since a pivot's own FK columns
 * are independently cross-BC-eligible (e.g. `hubAppAccount.account` ->
 * `iam/account`).
 */
export function buildCrossBcRelationCandidates(
  schema: ModuleDefinitionSchema,
): CrossBcRelationCandidate[] {
  const ownerBoundedContextCamelCase = toCamelCase(schema.boundedContextName);
  const ownerBoundedContextKebab = toKebabCase(schema.boundedContextName);
  const ownerKey = schemaMapKey(schema.boundedContextName, schema.moduleName);
  const ownerModuleKebab = toKebabCase(schema.moduleName);

  const candidates: CrossBcRelationCandidate[] = [];

  for (const property of getPropertiesWithRelationship(schema.aggregateProperties)) {
    if (isSameBoundedContext(schema, property)) continue;

    const relation = buildRelationEntry(schema, property);
    if (!relation) continue;

    const [targetBoundedContextKebab] = property.relationship!.modulePath.split('/');
    // `modulePath` segments are already kebab-case by YAML convention (e.g.
    // `o-auth/application`) — `moduleNameFromModulePath` just joins the
    // remaining segments, no further normalization needed.
    const targetModuleKebab = moduleNameFromModulePath(property.relationship!.modulePath);

    candidates.push({
      ownerBoundedContextCamelCase,
      ownerBoundedContextKebab,
      ownerKey,
      ownerModuleKebab,
      relation,
      targetBoundedContextKebab,
      targetModuleKebab,
    });
  }

  return candidates;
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

  if (schema.i18nStrategy === 'table' && hasI18nProperties(schema.aggregateProperties ?? [])) {
    relations.push(buildI18nTableRelationEntry(schema));
  }

  return {
    // Barrel import (alias, not relative): even though the relations file
    // (F5 group 12.1: `@app/<bc>/<bc>.relations.ts`, BC root) and the schema
    // file (`@app/<bc>/<mod>/infrastructure/drizzle/`) now live under the
    // SAME `@app/<bc>/` tree, the module barrel is still the public surface
    // a sibling file imports from (HR-BARRELS-002) — not a reach-in relative
    // path to the module's internal `infrastructure/drizzle/` subdirectory.
    importPath: `@app/${bcKebab}/${modKebab}/index.js`,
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
    importPath: `@app/${bcKebab}/${modKebab}/index.js`,
    key: customFieldValueSchemaMapKey(schema),
    relations: [{ expression: `r.one.${ownKey}()`, label: toCamelCase(schema.moduleName) }],
    tableSymbol: getCustomFieldValueTableSymbol(schema),
  };
}

/**
 * Builds the i18n companion table's OWN module entry (design.md D5, mirrors
 * {@link buildCustomFieldValueRelationsModuleEntry} — "the inverse") —
 * registered as a SEPARATE `upsertBcRelationsFile` call, since the companion
 * is not driven by an `aggregateProperties` relationship loop and needs its
 * own schema-map key for `r.<key>` to resolve inside the parent's
 * `<module>I18n` expression above. Returns `null` when the aggregate has not
 * opted into `i18nStrategy: 'table'` with `isI18n` fields — callers should
 * skip the extra upsert entirely (non-breaking: `embedded`/plain modules get
 * zero relations-file churn).
 */
export function buildI18nTableRelationsModuleEntry(
  schema: ModuleDefinitionSchema,
): BcRelationsModuleEntry | null {
  if (!(schema.i18nStrategy === 'table' && hasI18nProperties(schema.aggregateProperties ?? [])))
    return null;

  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const ownKey = schemaMapKey(schema.boundedContextName, schema.moduleName);

  return {
    // Satellite of the parent module (same convention as the custom-field-value
    // companion) — the i18n table's pgTable symbol is exported from the SAME
    // module barrel as the parent, not a barrel of its own.
    importPath: `@app/${bcKebab}/${modKebab}/index.js`,
    key: i18nTableSchemaMapKey(schema),
    relations: [{ expression: `r.one.${ownKey}()`, label: toCamelCase(schema.moduleName) }],
    tableSymbol: getI18nTableTableSymbol(schema),
  };
}
