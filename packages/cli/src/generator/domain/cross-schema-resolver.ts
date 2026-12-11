/**
 * SPEC-15 cross-schema resolution helpers.
 * When the parent's codegen needs the FK property pointing back to it from a child module,
 * it loads the child schema on-demand. These helpers encapsulate the loading + lookup.
 */

import type { ModuleDefinitionSchema, Property } from './model.js';

import { toCamelCase } from '../utils/string-utils.js';
import { RELATIONSHIP_TYPE } from './config.js';
import {
  getDisplayFieldFirstIdentifier,
  getDisplayFieldRelations,
  getDisplayFieldTemplate,
} from './display-field.js';
import { buildI18nEmbeddedColumns, isEmbeddedI18n } from './i18n-embedded.js';
import { getI18nTableRelationLabel } from './i18n-table.js';
import {
  getI18nProperties,
  getQueryableI18nFieldNames,
  isForeignKeyRelationshipProperty,
} from './property-filters.js';
import { getPropertyName } from './property-mappers.js';
import { isTextShapedPropertyType, toNonTextSqlTypeNoun } from './relation-search-eligibility.js';
import { loadSchema } from './schema-loader.js';
import { WidgetType } from './widget-type.js';

/**
 * Resolves the FK property name on the child pointing back to the parent.
 * Used by `widget.type: grid-elements-manager` dispatch to compute `parentFilter` and `parentDefaults`.
 *
 * Walks `aggregateProperties` in YAML order; returns the first property whose
 * `relationship.type === 'many-to-one'` AND `relationship.modulePath === parentModulePath`.
 * Throws if no such property exists.
 *
 * @param parentModulePath path of the parent module, format `<bc>/<mod>`.
 * @param childModulePath  path of the child module, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function resolveChildFkField(
  parentModulePath: string,
  childModulePath: string,
  cwd: string = process.cwd(),
): string {
  const [childBc, childMod] = childModulePath.split('/');
  if (!childBc || !childMod) {
    throw new Error(
      `[SPEC-15] resolveChildFkField: invalid childModulePath '${childModulePath}'. Expected format '<bc>/<mod>'.`,
    );
  }

  const childSchema = loadSchema(childBc, childMod, cwd);
  return findFkProperty(childSchema, parentModulePath);
}

/**
 * Pure lookup over an already-loaded child schema. Exposed separately for
 * tests and for callers that have the schema in hand.
 */
export function findFkProperty(
  childSchema: ModuleDefinitionSchema,
  parentModulePath: string,
): string {
  for (const prop of childSchema.aggregateProperties) {
    if (
      prop.relationship?.type === 'many-to-one' &&
      prop.relationship.modulePath === parentModulePath
    ) {
      return prop.name;
    }
  }

  throw new Error(
    `[SPEC-15] No many-to-one back-reference found in ${childSchema.boundedContextName}/${childSchema.moduleName} pointing to ${parentModulePath}. The child module must declare a property with relationship.type: many-to-one and relationship.modulePath: ${parentModulePath} for grid-elements-manager to work.`,
  );
}

/**
 * Resolves a single display-field property name of a target aggregate.
 * Loads the target schema on-demand and returns a property identifier
 * suitable for FK accessor-key emission.
 *
 * Resolution rules (delegated to `getDisplayFieldFirstIdentifier`):
 *   - **Identifier-shape `displayField`** → returns the identifier directly.
 *   - **Template-shape `displayField`** (e.g. `'{code} - {name}'`) →
 *     returns the **first** identifier matched left-to-right in the
 *     template (`'code'`). The columns template emits a comment flagging
 *     the heuristic so a downstream maintainer can spot it.
 *   - **No valid placeholder in the template** (e.g. `'literal text'`,
 *     `'{}'`, `'{not.a.field}'`) → falls back to `'name'`.
 *   - **Default (unset)** → returns `'name'`.
 *
 * Used by the columns template's FK auto-include to emit the correct
 * null-safe `accessorFn: (row) => row.<rel>?.<targetDisplayField> ?? ''`.
 *
 * Delegates to {@link getTargetDisplayFieldInfo} for the actual schema load +
 * identifier resolution — this function is now a thin `.name` projection over
 * it, so the "resolve target displayField" logic exists in exactly ONE place.
 *
 * @param targetModulePath path of the target aggregate, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function getTargetDisplayField(
  targetModulePath: string,
  cwd: string = process.cwd(),
): string {
  return getTargetDisplayFieldInfo(targetModulePath, cwd).name;
}

/** Result of resolving a target aggregate's display-field, including whether it is embedded-i18n. */
export interface TargetDisplayFieldInfo {
  /** `'<base>I18n'` — present only when `isEmbeddedI18n`. */
  i18nName?: string;
  /** `true` iff `name` is an `isI18n` property AND the target is NOT table-strategy. */
  isEmbeddedI18n: boolean;
  /**
   * Defect F (harden-generator-emission-contract, design.md D12): `true` when
   * the resolved display-field is text-shaped (`varchar`/`text`/`char`, the
   * masked-on-read text clones, or embedded-i18n — always a derived text
   * column). A relation column over a `false` target must NOT be emitted
   * `searchable`/`filterable`: the search box and filter UI build `iLike`,
   * which Postgres rejects against a non-text column (`42883`).
   */
  isTextDisplayField: boolean;
  /** First identifier of the target's `front.displayField` (same rules as `getTargetDisplayField`). */
  name: string;
  /**
   * Human-readable SQL type noun for the "NOT searchable/filterable" comment
   * the columns template emits — present only when `isTextDisplayField` is
   * `false`.
   */
  nonTextSqlTypeNoun?: string;
  /** `'<base>I18nSearchText'` — present only when `isEmbeddedI18n`. */
  searchTextName?: string;
}

/**
 * Sister helper to `getTargetDisplayField`: resolves, in a SINGLE load of the
 * target schema, everything the columns template's three relation branches
 * (FK many-to-one, HasOne, many-to-many) need to emit a display column whose
 * target `displayField` may be an embedded-i18n field — the map/search-text
 * column names, so the caller never has to reload the schema or re-derive
 * `isEmbeddedI18n` itself.
 *
 * `name` is computed exactly as `getTargetDisplayField` does today. When the
 * property named `name` on the target aggregate is `isI18n: true` under a
 * non-`'table'` `i18nStrategy`, `isEmbeddedI18n` is `true` and `i18nName`/
 * `searchTextName` are derived via `buildI18nEmbeddedColumns(name)`.
 * Otherwise (table-strategy i18n, or a plain scalar `name`) `isEmbeddedI18n`
 * is `false` and the two derived names are omitted.
 *
 * `getTargetDisplayField` is left unchanged and keeps powering the
 * search-select pipe args and delete-toast property access, which only need
 * the scalar identifier.
 *
 * @param targetModulePath path of the target aggregate, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function getTargetDisplayFieldInfo(
  targetModulePath: string,
  cwd: string = process.cwd(),
): TargetDisplayFieldInfo {
  const [targetBc, targetMod] = targetModulePath.split('/');
  if (!targetBc || !targetMod) {
    throw new Error(
      `getTargetDisplayFieldInfo: invalid targetModulePath '${targetModulePath}'. Expected format '<bc>/<mod>'.`,
    );
  }

  const targetSchema = loadSchema(targetBc, targetMod, cwd);
  const name = getDisplayFieldFirstIdentifier(targetSchema);
  const property = targetSchema.aggregateProperties.find((p) => p.name === name);
  const embedded = isEmbeddedI18n(Boolean(property?.isI18n), targetSchema.i18nStrategy);

  if (!embedded) {
    // An embedded-i18n target is always text (its search column is the
    // derived `<prop>SearchText`, text by construction) — only a non-embedded
    // target's raw declared type decides here (Defect F, design.md D12).
    // A table-strategy i18n display field is reported exactly like a plain
    // text one: the backend searches/sorts/filters it through the relation
    // like any other text column, so the caller needs no distinct flag.
    const isTextDisplayField = isTextShapedPropertyType(property?.type);
    if (isTextDisplayField) {
      return { isEmbeddedI18n: false, isTextDisplayField, name };
    }

    return {
      isEmbeddedI18n: false,
      isTextDisplayField,
      name,
      nonTextSqlTypeNoun: toNonTextSqlTypeNoun(property?.type),
    };
  }

  const { i18nName, searchTextName } = buildI18nEmbeddedColumns(name);
  return {
    i18nName,
    isEmbeddedI18n: true,
    isTextDisplayField: true,
    name,
    searchTextName,
  };
}

/**
 * Resolves a target aggregate's `displayField` as a placeholder template
 * suitable for the `ToOptionsPipe` runtime pipe in the Aurora frontend lib.
 *
 * Resolution rules (delegated to `getDisplayFieldTemplate`):
 *   - **Identifier shape** (`'email'`) → returns `'{email}'`.
 *   - **Template shape** (`'{code} - {name}'`) → returns verbatim.
 *   - **Default (unset)** → returns `'{name}'`.
 *
 * Used by the search-select-family relationship partials to emit the pipe
 * argument in the form-component template. Sister to
 * `getTargetDisplayField`, which returns a single property identifier for
 * FK accessor-key emission.
 *
 * @param targetModulePath path of the target aggregate, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function getTargetDisplayFieldTemplate(
  targetModulePath: string,
  cwd: string = process.cwd(),
): string {
  const [targetBc, targetMod] = targetModulePath.split('/');
  if (!targetBc || !targetMod) {
    throw new Error(
      `getTargetDisplayFieldTemplate: invalid targetModulePath '${targetModulePath}'. Expected format '<bc>/<mod>'.`,
    );
  }

  const targetSchema = loadSchema(targetBc, targetMod, cwd);
  return getDisplayFieldTemplate(targetSchema);
}

/**
 * Distinct relations the target aggregate's `front.displayField` reads through
 * relation path placeholders (`{<relation>.<field>}`), in first-appearance
 * order. `[]` when the label is flat. Every selector of the target loads
 * exactly these relations.
 *
 * @param targetModulePath path of the target aggregate, format `<bc>/<mod>`.
 * @param cwd              working directory (defaults to `process.cwd()`).
 */
export function getTargetDisplayFieldRelations(
  targetModulePath: string,
  cwd: string = process.cwd(),
): string[] {
  const [targetBc, targetMod] = targetModulePath.split('/');
  if (!targetBc || !targetMod) {
    throw new Error(
      `getTargetDisplayFieldRelations: invalid targetModulePath '${targetModulePath}'. Expected format '<bc>/<mod>'.`,
    );
  }

  return getDisplayFieldRelations(loadSchema(targetBc, targetMod, cwd));
}

/**
 * Relations to load when the record's linked value of `property` is reloaded from its target for
 * its label: the target's display-field relations, for the widgets that label an already-selected
 * value from the record itself (`async-search-select` prepends it to its first page; the two
 * many-to-many search selects bind `[selected]` to it). `[]` for every other widget, which labels
 * the selected value from its full option list, and for a flat target.
 *
 * @param property relational property of the consumer aggregate.
 * @param cwd      working directory (defaults to `process.cwd()`).
 */
export function getLinkedLabelRelations(
  property: Property,
  cwd: string = process.cwd(),
): string[] {
  const modulePath = property.relationship?.modulePath;
  if (!modulePath) return [];

  const widget = property.widget?.type;
  const labelsFromRecord =
    property.relationship?.type === RELATIONSHIP_TYPE.MANY_TO_MANY
      ? widget === WidgetType.MULTIPLE_SEARCH_SELECT ||
        widget === WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT
      : widget === WidgetType.ASYNC_SEARCH_SELECT || widget === WidgetType.GRID_SELECT_ELEMENT;

  return labelsFromRecord ? getTargetDisplayFieldRelations(modulePath, cwd) : [];
}

/**
 * One of `schema`'s cardinality-one relations whose TARGET declares
 * `i18nStrategy: 'table'` with at least one `isI18n` field.
 */
export interface I18nTableRelationInfo {
  /** Camel-cased `isI18n` property names of the target, in YAML order (e.g. `['name', 'slug']`). */
  i18nFieldNames: string[];
  /** `getI18nTableRelationLabel(targetSchema)` — the target's OWN companion relation label (e.g. `'countryI18n'`). */
  i18nRelationLabel: string;
  /**
   * `i18nFieldNames` minus masked-on-read types (`password`/`secret`/`encrypted`) — the list a
   * generated read handler passes to `rewriteI18nFieldReferences` (i18n-table-search-and-sort,
   * design D9/D11). Computed by the SAME helper (`getQueryableI18nFieldNames`) the root case uses,
   * so the root and relation lists cannot drift apart.
   */
  queryableI18nFieldNames: string[];
  /** The RQB relation accessor name on `schema` itself (e.g. `'country'`) — `relationship.field`, camel-cased. */
  relationField: string;
}

/**
 * Every cardinality-one relation of `schema` — many-to-one, or one-to-one
 * WITH an owned FK column (BelongsTo; mirrors `isForeignKeyRelationshipProperty`,
 * the same predicate the frontend columns template already uses to decide
 * "does this relation need a `relations` node to load its target") — whose
 * target aggregate is itself `table`-i18n with at least one `isI18n` field.
 *
 * An inverse one-to-one nav (no owned FK column, `relationship.field === ''`)
 * is excluded: it has no physical column on THIS side, so it is not one of
 * the relations the read handlers add a language-filtered companion load
 * for — a non-goal. To-many relations (one-to-many, many-to-many) are
 * excluded for the same reason — no consumer needs them and the
 * flatten/guard shape assumes a single related row.
 *
 * Reuses {@link getI18nTableRelationLabel} and the same
 * `getI18nProperties` + `getPropertyName` chain the root i18n-table
 * templates use, so the root and nested relation names cannot drift apart.
 *
 * @param schema the consumer's OWN schema (already loaded — this helper
 *               does not load it).
 * @param cwd    working directory used to load each relation's TARGET
 *               schema (defaults to `process.cwd()`).
 */
export function getI18nTableRelations(
  schema: ModuleDefinitionSchema,
  cwd: string = process.cwd(),
): I18nTableRelationInfo[] {
  const relations: I18nTableRelationInfo[] = [];

  for (const property of schema.aggregateProperties ?? []) {
    const { relationship } = property;
    if (!relationship || !isForeignKeyRelationshipProperty(property)) continue;

    const [targetBc, targetMod] = relationship.modulePath.split('/');
    if (!targetBc || !targetMod) continue;

    const targetSchema = loadSchema(targetBc, targetMod, cwd);
    const i18nProperties = getI18nProperties(targetSchema.aggregateProperties ?? []);
    if (targetSchema.i18nStrategy !== 'table' || i18nProperties.length === 0) continue;

    relations.push({
      i18nFieldNames: i18nProperties.map((p) => toCamelCase(getPropertyName(p))),
      i18nRelationLabel: getI18nTableRelationLabel(targetSchema),
      queryableI18nFieldNames: getQueryableI18nFieldNames(targetSchema.aggregateProperties ?? []),
      relationField: toCamelCase(relationship.field),
    });
  }

  return relations;
}
