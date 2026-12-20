/**
 * Type-mapping functions: convert a Property into the type string for each context
 * (Sequelize, GraphQL, JavaScript, DTO, Swagger, etc.).
 */

import type { ImportStatement, ModuleDefinitionSchema, Property } from './model.ts';

import { toCamelCase, toKebabCase, toPascalCase } from '../utils/string-utils.ts';
import {
  DASHBOARD_COLUMN_TYPES,
  DRIZZLE_COLUMNS,
  DTO_TYPES,
  GENDER,
  GRAPHQL_TYPES,
  JAVASCRIPT_MODEL_TYPES,
  JAVASCRIPT_TYPES,
  REFERENTIAL_ACTION,
  SWAGGER_TYPES,
} from './config.ts';
import { buildI18nEmbeddedColumns } from './i18n-embedded.ts';
import { loadSchema, parseBoundedContextModule } from './schema-loader.ts';
import { WidgetType } from './widget-type.ts';

/** Get the effective property name (handles many-to-many → singularNameIds). */
export function getPropertyName(property: Property): string {
  if (property.relationship?.type === 'many-to-many') {
    return `${property.relationship.singularName}Ids`;
  }

  return property.name;
}

/**
 * Get the singular name for a relationship property — used to derive stable
 * per-relation identifiers in generated code (e.g. `<rel>Options`,
 * `<rel>Columns` inputs in form components, `<rel>Options$` observables in
 * resolvers).
 *
 * Convention (mirrors what YAML schemas declare):
 * - Many-to-many: `relationship.singularName` is required (e.g. `role` for a
 *   `roleIds` array property).
 * - Many-to-one / one-to-one / one-to-many: `relationship.field` carries the
 *   singular target name (e.g. `boundedContext` for a `boundedContextId` FK);
 *   `singularName` is typically NOT declared on these.
 *
 * Falls back through both. Returns `''` if the property has no relationship —
 * callers should only invoke this for relationship properties.
 */
export function getRelationshipSingularName(property: Property): string {
  return property.relationship?.singularName ?? property.relationship?.field ?? '';
}

/** Get enum options, uppercased and trimmed. */
export function getPropertyEnumOptions(
  property: Property,
): string[] | undefined {
  if (
    property.type === 'array' &&
    property.arrayOptions?.type === 'enum'
  ) {
    return property.arrayOptions.enumOptions?.map((o) =>
      o.trim().toUpperCase(),
    );
  }

  return property.enumOptions?.map((o) => o.trim().toUpperCase());
}

/** Get enum options as a single quoted string: 'A','B','C' */
export function getPropertyStringEnumOptions(
  property: Property,
): string {
  return (
    getPropertyEnumOptions(property)
      ?.map((o) => `'${o}'`)
      .join(',') ?? ''
  );
}

/** Generate union literal type for enum: 'ACTIVE' | 'INACTIVE' */
export function getEnumUnionLiteralType(property: Property): string {
  const options = getPropertyEnumOptions(property);
  if (!options || options.length === 0) return 'string';
  return options.map((o) => `'${o}'`).join(' | ');
}

/** Get the reference key for a relationship (defaults to 'id'). */
export function getReferenceKey(property: Property): string {
  return property.relationship?.key ?? 'id';
}

/**
 * Second argument of Drizzle's `.references()` for the declared `onDelete` / `onUpdate`, or `''`
 * when neither is. Throws on an unknown value: a failed lookup would write `undefined` into the
 * generated file.
 */
export function getReferenceActions(property: Property): string {
  const entries = (['onDelete', 'onUpdate'] as const)
    .filter((key) => property.relationship?.[key] !== undefined)
    .map((key) => {
      const action = property.relationship![key]!;
      if (!Object.hasOwn(REFERENTIAL_ACTION, action)) {
        throw new Error(
          `Property '${property.name}': relationship.${key} '${action}' is not valid. Use one of: ${Object.keys(REFERENTIAL_ACTION).join(', ')}.`,
        );
      }

      return `${key}: '${REFERENTIAL_ACTION[action]}'`;
    });

  return entries.length > 0 ? `, { ${entries.join(', ')} }` : '';
}

/** Get the default value for a property, formatted for code output. */
export function getDefaultValue(property: Property): unknown {
  if (property.defaultValue === undefined) return undefined;

  // `decimal` compiles to Drizzle's `numeric` column builder, whose `.default()`
  // only accepts `string | SQL<unknown>` — never a bare `number` — so it stays
  // precise for arbitrary-precision values a JS float would round. Every other
  // numeric/boolean type's builder (`boolean`, `integer`, `bigint`, …) accepts
  // the bare value, so this branch must stay narrowly scoped to `decimal`.
  if (property.type === 'decimal' && typeof property.defaultValue === 'number') {
    return `'${property.defaultValue}'`;
  }

  if (
    typeof property.defaultValue === 'boolean' ||
    typeof property.defaultValue === 'number'
  ) {
    return property.defaultValue;
  }

  if (property.type === 'array') {
    if (Array.isArray(property.defaultValue)) {
      const items = (property.defaultValue as string[])
        .map((item) => `'${item}'`)
        .join(', ');
      return `[${items}]`;
    }

    return property.defaultValue;
  }

  // Object/array defaults (json/jsonb columns): a template string would
  // collapse them to '[object Object]' — serialize to a valid inline literal.
  if (typeof property.defaultValue === 'object' && property.defaultValue !== null) {
    return JSON.stringify(property.defaultValue);
  }

  return `'${property.defaultValue}'`;
}

/** Drizzle `pgTable` column builder expression for a property (successor of `getSequelizeType`). */
export function getDrizzleColumn(property: Property): string {
  return DRIZZLE_COLUMNS[property.type](property);
}

export function getJavascriptType(property: Property): string {
  if (property.type === 'relationship') {
    return `${property.relationship?.aggregateName}[]`;
  }

  return JAVASCRIPT_TYPES[property.type];
}

export function getJavascriptModelType(property: Property): string {
  if (property.relationship?.type === 'many-to-many') {
    return JAVASCRIPT_TYPES.manyToMany;
  }

  if (property.type === 'relationship') {
    return `${property.relationship?.aggregateName}[]`;
  }

  if (property.type === 'array' && property.arrayOptions) {
    return `${JAVASCRIPT_MODEL_TYPES[property.arrayOptions.type]}[]`;
  }

  return JAVASCRIPT_MODEL_TYPES[property.type];
}

function getJavascriptCrudType(property: Property): string {
  if (property.relationship?.type === 'many-to-many') {
    return JAVASCRIPT_TYPES.manyToMany;
  }

  if (property.type === 'relationship') {
    return `${property.relationship?.aggregateName}[]`;
  }

  if (property.type === 'array' && property.arrayOptions) {
    return `${JAVASCRIPT_TYPES[property.arrayOptions.type]}[]`;
  }

  if (property.type === 'enum') {
    return getEnumUnionLiteralType(property);
  }

  return JAVASCRIPT_TYPES[property.type];
}

export const getJavascriptCreateType = getJavascriptCrudType;
export const getJavascriptUpdateType = getJavascriptCrudType;
export const getJavascriptDeleteType = getJavascriptCrudType;
export const getJavascriptResponseType = getJavascriptCrudType;

export function getGraphqlType(
  property: Property,
): string | undefined {
  if (
    property.relationship?.type === 'one-to-many' ||
    property.relationship?.type === 'many-to-many'
  ) {
    return `[${property.relationship.aggregateName}]`;
  }

  if (
    property.relationship?.type === 'many-to-one' ||
    property.relationship?.type === 'one-to-one'
  ) {
    return property.relationship.aggregateName;
  }

  if (property.type === 'array' && property.arrayOptions) {
    return `[${GRAPHQL_TYPES[property.arrayOptions.type]}!]`;
  }

  return GRAPHQL_TYPES[property.type];
}

export function getGraphqlCreateType(
  property: Property,
  resolveModuleName?: (modulePath: string) => null | string,
  resolveBcName?: (modulePath: string) => null | string,
): string {
  if (property.relationship?.type === 'many-to-many') {
    return GRAPHQL_TYPES.manyToMany;
  }

  if (
    property.relationship?.type === 'one-to-one' &&
    !property.relationship.field &&
    resolveModuleName &&
    resolveBcName
  ) {
    const bc = resolveBcName(property.relationship.modulePath);
    const mod = resolveModuleName(property.relationship.modulePath);
    return `${toPascalCase(bc ?? '')}Create${toPascalCase(mod ?? '')}Input`;
  }

  if (property.type === 'array' && property.arrayOptions) {
    return `[${GRAPHQL_TYPES[property.arrayOptions.type]}!]`;
  }

  return GRAPHQL_TYPES[property.type];
}

export function getGraphqlUpdateType(
  property: Property,
  resolveModuleName?: (modulePath: string) => null | string,
  resolveBcName?: (modulePath: string) => null | string,
): string {
  if (property.relationship?.type === 'many-to-many') {
    return GRAPHQL_TYPES.manyToMany;
  }

  if (
    property.relationship?.type === 'one-to-one' &&
    !property.relationship.field &&
    resolveModuleName &&
    resolveBcName
  ) {
    const bc = resolveBcName(property.relationship.modulePath);
    const mod = resolveModuleName(property.relationship.modulePath);
    return `${toPascalCase(bc ?? '')}Update${toPascalCase(mod ?? '')}Input`;
  }

  if (property.type === 'array' && property.arrayOptions) {
    return `[${GRAPHQL_TYPES[property.arrayOptions.type]}!]`;
  }

  return GRAPHQL_TYPES[property.type];
}

export function getDtoType(property: Property): string {
  return DTO_TYPES[property.type](property);
}

export function getSwaggerType(property: Property): string {
  return SWAGGER_TYPES[property.type];
}

export function getColumnDataType(property: Property): string {
  return DASHBOARD_COLUMN_TYPES[property.type];
}

function loadRelationshipSchema(modulePath: string): ModuleDefinitionSchema | null {
  try {
    const { boundedContextName, moduleName } = parseBoundedContextModule(modulePath);
    return loadSchema(boundedContextName, moduleName);
  } catch {
    return null;
  }
}

/** Get module name (singular) from a relationship modulePath like 'iam/account'. */
export function getModuleNameFromPropertyRelationship(modulePath: string): null | string {
  return loadRelationshipSchema(modulePath)?.moduleName ?? null;
}

/** Get module names (plural) from a relationship modulePath like 'iam/account'. */
export function getModuleNamesFromPropertyRelationship(modulePath: string): null | string {
  return loadRelationshipSchema(modulePath)?.moduleNames ?? null;
}

/** Get aggregate name from a relationship modulePath. */
export function getAggregateNameFromPropertyRelationship(modulePath: string): null | string {
  return loadRelationshipSchema(modulePath)?.aggregateName ?? null;
}

/** Get bounded context name from a relationship modulePath. */
export function getBoundedContextNameFromPropertyRelationship(modulePath: string): null | string {
  return loadRelationshipSchema(modulePath)?.boundedContextName ?? null;
}

/**
 * Get the gendered i18n key suffix (`'F'` | `'M'`) for the module referenced
 * by a relationship modulePath. Used by partials that render buttons/toasts
 * about the RELATED module (e.g. "New Tag" inside the User detail page) —
 * the gender must match that module's `front.gender`, not the host module's.
 *
 * Defaults to `'M'` (masculine) when the related schema cannot be loaded or
 * declares no explicit gender.
 */
export function getGenderKeyFromPropertyRelationship(modulePath: string): 'F' | 'M' {
  return loadRelationshipSchema(modulePath)?.front?.gender === GENDER.FEMININE ? 'F' : 'M';
}

/** Get aggregate properties from a relationship modulePath. */
export function getPropertiesFromPropertyRelationship(modulePath: string): null | Property[] {
  return loadRelationshipSchema(modulePath)?.aggregateProperties ?? null;
}

/** Get full schema from a relationship modulePath. */
export function getSchemaFromPropertyRelationship(modulePath: string): ModuleDefinitionSchema | null {
  return loadRelationshipSchema(modulePath);
}

/**
 * Same as {@link getSchemaFromPropertyRelationship}, but THROWS a clear,
 * actionable error instead of swallowing the load failure into `null`.
 *
 * Reserved for call sites where a missing/malformed related schema MUST fail
 * loudly at render time — e.g. a template that then does
 * `for (const p of relatedSchema.aggregateProperties)` on the result. Letting
 * `null`/`undefined` flow into a `for...of` produces an opaque
 * `TypeError: undefined is not iterable`, which names neither the offending
 * relationship nor the modulePath that failed to resolve. This wraps
 * `parseBoundedContextModule`/`loadSchema`'s own error (e.g. "Schema file not
 * found: <path>") with the raw `modulePath` string (exactly as declared in
 * the YAML, forward-slash form, OS-independent) so the message is greppable
 * regardless of which of the two underlying calls failed.
 */
export function requireSchemaFromPropertyRelationship(modulePath: string): ModuleDefinitionSchema {
  try {
    const { boundedContextName, moduleName } = parseBoundedContextModule(modulePath);
    return loadSchema(boundedContextName, moduleName);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Cannot resolve related aggregate schema for relationship modulePath "${modulePath}": ${reason}`,
    );
  }
}

/** CSS column class for a form group field based on property type/length. */
export function calculateFormGroupCol(property: Property): string {
  switch (property.type) {
    case 'boolean': {
      return 'col-4';
    }

    case 'char': {
      if (property.length === undefined || property.length === 0) return 'col-12';
      if (property.length < 11) return 'col-2';
      if (property.length < 31) return 'col-4';
      if (property.length < 51) return 'col-6';
      if (property.length < 71) return 'col-8';
      if (property.length < 91) return 'col-10';
      return 'col-12';
    }

    case 'date':
    case 'dateTime':
    case 'enum': {
      return 'col-4';
    }

    case 'decimal': {
      if (!property.decimals) return 'col-12';
      if (property.decimals[0] < 11) return 'col-2';
      if (property.decimals[0] < 31) return 'col-4';
      if (property.decimals[0] < 51) return 'col-6';
      if (property.decimals[0] < 71) return 'col-8';
      if (property.decimals[0] < 91) return 'col-10';
      return 'col-12';
    }

    case 'id': {
      if (property.widget?.type === WidgetType.GRID_SELECT_ELEMENT) return 'col-start-1 col-6';
      return 'col-6';
    }

    case 'int':
    case 'smallint': {
      if (!property.maxLength) return 'col-12';
      if (property.maxLength < 11) return 'col-2';
      if (property.maxLength < 31) return 'col-4';
      if (property.maxLength < 51) return 'col-6';
      if (property.maxLength < 71) return 'col-8';
      if (property.maxLength < 91) return 'col-10';
      return 'col-12';
    }

    case 'relationship': {
      if (property.widget?.type === WidgetType.MULTIPLE_SELECT) return 'col-6';
      return 'col-12';
    }

    case 'text': {
      return 'col-12';
    }

    case 'timestamp': {
      return 'col-4';
    }

    case 'varchar': {
      if (!property.maxLength) return 'col-12';
      if (property.maxLength < 11) return 'col-2';
      if (property.maxLength < 31) return 'col-4';
      if (property.maxLength < 51) return 'col-6';
      if (property.maxLength < 71) return 'col-8';
      if (property.maxLength < 91) return 'col-10';
      return 'col-12';
    }

    default: {
      return 'col-12';
    }
  }
}

/**
 * HTML `<input type="number">` `step` for a numeric property. The browser only
 * accepts values that are exact multiples of `step`, so it MUST match the
 * property's actual scale — a `decimal` with `decimals: [precision, scale]`
 * gets `10^-scale`, written as a plain decimal string (never exponential
 * notation: `String(10 ** -7)` is `"1e-7"`, which `<input step>` rejects).
 * A `decimal` with no declared `decimals` and every `float` keep the coarse
 * `'0.01'` (their scale is not declared exactly); every other numeric type
 * keeps `'1'`.
 */
export function getNumberInputStep(property: Property): string {
  if (property.type === 'decimal' && property.decimals) {
    const scale = property.decimals[1];
    if (scale > 0) return `0.${'0'.repeat(scale - 1)}1`;
    return '1';
  }

  if (property.type === 'decimal' || property.type === 'float') {
    return '0.01';
  }

  return '1';
}

/**
 * Whether a property should be rendered (filters out internal i18n fields,
 * etc.).
 *
 * `i18nStrategy` (design.md D6, add-i18n-table-codegen change, group 3)
 * gates which allow-rule an `isI18n: true` property follows:
 * - `embedded` (default — matches `schema.i18nStrategy ?? 'embedded'`
 *   elsewhere, e.g. `handler-utils.ts`'s `buildOptions`): the field persists
 *   as the derived per-locale jsonb map on the PARENT row, so it is always
 *   allowed except for the reserved structural names below.
 * - `table`: the field is a plain scalar COLUMN on the companion table
 *   (design.md D1/D3), written/read via `Content-Language` — it behaves like
 *   ANY other property for allow-purposes, so it falls through to the
 *   generic autoIncrement/readonly/relationship checks instead of the
 *   embedded-only early return.
 */
export function isAllowProperty(
  moduleName: string,
  property: Property,
  options: {
    allowAutoIncrement?: boolean;
    allowCreateOnly?: boolean;
    allowManyToManyRelationShip?: boolean;
    allowOneToManyRelationShip?: boolean;
    allowReadonly?: boolean;
    i18nStrategy?: 'embedded' | 'table';
  } = {},
): boolean {
  const {
    allowAutoIncrement = true,
    allowCreateOnly = true,
    allowManyToManyRelationShip = true,
    allowOneToManyRelationShip = false,
    allowReadonly = true,
    i18nStrategy = 'embedded',
  } = options;

  if (property.isI18n && i18nStrategy !== 'table') {
    const camelMod = toCamelCase(moduleName);
    return (
      property.name !== 'id' &&
      property.name !== 'rowId' &&
      property.name !== camelMod + 'Id' &&
      property.name !== 'createdAt' &&
      property.name !== 'updatedAt' &&
      property.name !== 'deletedAt'
    );
  }

  if (property.autoIncrement && !allowAutoIncrement) return false;
  if (property.readOnly && !allowReadonly) return false;
  if (property.createOnly && !allowCreateOnly) return false;

  if (property.relationship?.type === 'one-to-many') return allowOneToManyRelationShip;
  if (property.relationship?.type === 'many-to-many') return allowManyToManyRelationShip;

  return true;
}

/** Returns 'I18n' (or 'i18n-' when `kebab`) if the property is i18n, otherwise empty string. */
export function addI18nPropertySignature(property: Property, kebab = false): string {
  return property.isI18n ? (kebab ? 'i18n-' : 'I18n') : '';
}

/** Wrapper for getDrizzleColumn that accepts an optional config argument (ignored). */
export function getPropertyDrizzleColumn(property: Property, _config?: unknown): string {
  return getDrizzleColumn(property);
}

export type FieldSchemaEntry =
  | {
      cardinality: 'many' | 'one';
      kind: 'relation';
      name: string;
      targetAggregate: string;
      targetModulePath: string;
    }
  | {
      createOnly?: boolean;
      decimals?: [number, number];
      /** YAML description; set only for the aggregate's own entries of a module declaring `hasMcp: true`. */
      description?: string;
      enumOptions?: string[];
      kind: 'scalar';
      maxLength?: number;
      name: string;
      nullable?: boolean;
      readOnly?: boolean;
      rules?: { minLength: number; translationKey?: string };
      type: string;
    };

const STRING_TYPES_REQUIRING_MIN_LENGTH = new Set(['char', 'encrypted', 'secret', 'text', 'varchar']);

/**
 * `i18nStrategy` (design.md D6, add-i18n-table-codegen change, group 3)
 * defaults to `'embedded'` — matching `schema.i18nStrategy ?? 'embedded'`
 * elsewhere (e.g. `handler-utils.ts`'s `buildOptions`) — so every existing
 * caller that doesn't pass it keeps the pre-existing jsonb-map behaviour for
 * `isI18n: true` properties. Under `'table'`, those properties are plain
 * scalar columns on the companion table (design.md D1) and are typed/named
 * exactly like any other scalar entry.
 */
/**
 * Owning-schema identity needed to derive the i18n `translationKey` of the
 * required-many-to-many sibling entry (design.md D2/D4) — NOT carried by
 * `Property` itself (`prop.aggregateName` is optional and unset by the
 * schema-loader for top-level properties; see resolveFieldName's fallback).
 * Callers that never emit a required-m2m sibling (e.g. existing unit tests
 * asserting the `relation`-only shape) can omit this — the sibling branch
 * simply doesn't fire without a `nullable === false` many-to-many property.
 *
 * `moduleName` (NOT `aggregateName`) is the segment that goes into the key —
 * revised post-Judgment-Day round 1 (F3, user-approved): matches the
 * hand-written production precedent and avoids duplicating the bounded
 * context, which is already present via `boundedContextName`.
 */
export interface FieldSchemaOwnerContext {
  boundedContextName?: string;
  /** The module declares `hasMcp: true`: its own scalar entries carry the YAML description. */
  hasMcp?: boolean;
  moduleName?: string;
}

export function buildFieldSchemaEntries(
  properties: Property[],
  i18nStrategy: 'embedded' | 'table' = 'embedded',
  owner?: FieldSchemaOwnerContext,
): FieldSchemaEntry[] {
  const out: FieldSchemaEntry[] = [];
  for (const prop of properties) {
    const isShape2 = prop.type === 'relationship' && prop.relationship !== undefined;
    const isShape1 = prop.type !== 'relationship' && prop.relationship !== undefined;

    if (isShape2 && prop.relationship) {
      out.push({
        cardinality: cardinalityOfShape2(prop.relationship.type, prop),
        kind: 'relation',
        // toCamelCase — same normalization every OTHER codegen path applies (graphql.eta,
        // *.dto.ts.eta, the Drizzle schema template) via `it.fmt.toCamelCase`. Without it, an
        // acronym-shaped YAML name like `labelI18n` diverges from the property lodash's
        // camelCase tokenizer actually produces elsewhere (`labelI18N`), and the field-schema
        // entry silently stops governing the real field.
        name: toCamelCase(prop.name),
        targetAggregate: prop.relationship.aggregateName,
        targetModulePath: prop.relationship.modulePath,
      });

      // Required many-to-many sibling entry (design.md D2/D3, field-schema-generator
      // spec delta): dual emission — the `relation` entry above governs the read-side
      // navigation, this ADDITIONAL scalar entry governs the write-side `<singular>Ids`
      // key that the runtime ArrayTypeHandler validates against `rules.minLength`.
      // one-to-many is explicitly OUT of scope (its form widget is disabled in codegen —
      // see design.md Non-Goals), so this only fires for many-to-many.
      if (prop.relationship.type === 'many-to-many' && prop.nullable === false) {
        // F4a (Judgment Day round 1, hardening): fail loudly instead of silently
        // deriving a malformed key (empty bc/module segments, e.g. '.error.RolesRequired')
        // when the caller omits the context this derivation needs.
        if (!owner?.boundedContextName || !owner?.moduleName) {
          throw new Error(
            `buildFieldSchemaEntries: property "${prop.name}" is a required (nullable: false) many-to-many relationship and needs a translationKey, but no "owner" (boundedContextName/moduleName) was provided. Pass { boundedContextName, moduleName } as the 3rd argument.`,
          );
        }

        out.push({
          ...describeForMcp(prop, owner),
          kind: 'scalar',
          name: `${prop.relationship.singularName}Ids`,
          nullable: false,
          rules: {
            minLength: 1,
            translationKey: `${toKebabCase(owner.boundedContextName)}.error.${toCamelCase(owner.moduleName)}${toPascalCase(prop.name)}Required`,
          },
          type: 'array',
        });
      }

      continue;
    }

    out.push({ ...makeScalarEntry(prop, i18nStrategy), ...describeForMcp(prop, owner) });
    if (isShape1 && prop.relationship) {
      out.push({
        cardinality: cardinalityOfShape1(prop.relationship.type),
        kind: 'relation',
        name: resolveFieldName(prop),
        targetAggregate: prop.relationship.aggregateName,
        targetModulePath: prop.relationship.modulePath,
      });
    }
  }

  assertNoNameCollisions(out);

  return out;
}

/** The `description` key of an entry, only when the owning module declares `hasMcp: true`. */
function describeForMcp(prop: Property, owner?: FieldSchemaOwnerContext): { description?: string } {
  return owner?.hasMcp && prop.description !== undefined ? { description: prop.description } : {};
}

function assertNoNameCollisions(entries: FieldSchemaEntry[]): void {
  const seen = new Map<string, FieldSchemaEntry>();
  for (const entry of entries) {
    const existing = seen.get(entry.name);
    if (existing) {
      throw new Error(
        `Field schema name collision: "${entry.name}" is emitted by both a ${existing.kind} entry and a ${entry.kind} entry. Rename one of the contributing properties (e.g. via relationship.field).`,
      );
    }

    seen.set(entry.name, entry);
  }
}

function cardinalityOfShape1(type: string): 'many' | 'one' {
  if (type === 'many-to-one' || type === 'one-to-one') return 'one';
  throw new Error(`Unsupported shape 1 relationship type: ${type}`);
}

function cardinalityOfShape2(type: string, _prop: Property): 'many' | 'one' {
  if (type === 'one-to-one') return 'one';
  if (type === 'one-to-many' || type === 'many-to-many') return 'many';
  throw new Error(`Unsupported shape 2 relationship type: ${type}`);
}

export function resolveFieldName(prop: Property): string {
  if (prop.relationship?.field) return prop.relationship.field;
  if (/Id$/i.test(prop.name)) return prop.name.replace(/Id$/i, '');
  const aggregate = prop.aggregateName ?? '<unknown>';
  throw new Error(
    `Property "${prop.name}" in aggregate "${aggregate}" declares a relationship but omits relationship.field and does not end in "Id". Add relationship.field explicitly.`,
  );
}

function makeScalarEntry(
  prop: Property,
  i18nStrategy: 'embedded' | 'table' = 'embedded',
): FieldSchemaEntry {
  // isI18n fields route through the i18n-embedded helper instead of the plain
  // toCamelCase(prop.name) every other scalar entry uses: they persist as the
  // DERIVED jsonb column (`labelI18n`, lowercase n) — the same key the Drizzle
  // schema, the GraphQL/DTO input contract (design.md D7) and the
  // create/update-by-id recompute (design.md D8) all read/write. Plain
  // toCamelCase('labelI18n') would instead produce 'labelI18N' (see the
  // lodash digit/letter boundary quirk documented in i18n-embedded.ts),
  // silently detaching the field-schema entry from the real column.
  //
  // Under `i18nStrategy: 'table'` (design.md D6) the field is instead a
  // plain scalar COLUMN on the companion table — it must validate the
  // DECLARED YAML type, exactly like a non-i18n scalar entry, not the
  // embedded strategy's derived jsonb map.
  const isI18nField = Boolean(prop.isI18n) && i18nStrategy !== 'table';
  const entry: FieldSchemaEntry = {
    kind: 'scalar',
    name: isI18nField ? buildI18nEmbeddedColumns(prop.name).i18nName : toCamelCase(prop.name),
    // isI18n fields persist as a per-locale jsonb map (design.md D2), never as
    // their declared scalar type (e.g. varchar) — field-schema must validate
    // the shape actually stored, not the YAML-declared one.
    type: isI18nField ? 'jsonb' : prop.type,
  };
  if (prop.nullable !== undefined) entry.nullable = prop.nullable;

  // The remaining scalar-shape constraints (maxLength, enum options, decimals,
  // the string minLength rule) describe the DECLARED type (e.g. varchar(255))
  // — they don't apply once the entry has been re-typed to 'jsonb' above.
  if (!isI18nField) {
    const maxLength = prop.maxLength ?? prop.length;
    if (maxLength !== undefined) entry.maxLength = maxLength;

    if (prop.type === 'enum' && Array.isArray(prop.enumOptions) && prop.enumOptions.length > 0) {
      entry.enumOptions = prop.enumOptions;
    }

    if (Array.isArray(prop.decimals) && prop.decimals.length === 2) {
      entry.decimals = [prop.decimals[0], prop.decimals[1]];
    }

    if (STRING_TYPES_REQUIRING_MIN_LENGTH.has(prop.type) && prop.nullable === false) {
      entry.rules = { minLength: 1 };
    }
  }

  // non-editable-field-codegen: the FieldSchema is the only declaration the
  // backend write pipeline (`sanitizeRecord`) reads on every write, so the
  // flag has to travel here for the runtime rejection to exist at all — a
  // compile-time-only exclusion from the write contract was MEASURED not to
  // stop a write (design.md, measurements 8-10). Emitted only when `true`,
  // so a property without the flag keeps its entry byte-for-byte identical.
  // Canonical key ONLY (add-create-only-property-semantics): the loader
  // already normalized a deprecated `readonly:` YAML spelling into
  // `prop.readOnly`, so newly generated code never emits the old key.
  // An auto-increment column (e.g. `rowId`) is database-assigned: it is listed so the
  // FieldSchema covers every queryable column, and readOnly so a write payload carrying it is
  // rejected by `sanitizeRecord`.
  if (prop.readOnly || prop.autoIncrement) entry.readOnly = true;
  // createOnly (add-create-only-property-semantics): same rationale as
  // readOnly above — the flag must reach the FieldSchema for the
  // operation-aware runtime rejection to exist.
  if (prop.createOnly) entry.createOnly = true;

  return entry;
}

export function buildFieldSchemaImports(entries: FieldSchemaEntry[]): ImportStatement[] {
  const byPath = new Map<string, string>();
  for (const entry of entries) {
    if (entry.kind !== 'relation') continue;
    byPath.set(`@app/${entry.targetModulePath}/domain/index.js`, `${entry.targetAggregate}FieldSchema`);
  }

  return [...byPath.entries()].map(([path, identifier]) => ({
    items: [identifier],
    path,
  }));
}

// Aliases — templates reference these functions with the "Property" prefix/suffix.
export const getDefaultValueProperty = getDefaultValue;
export const getDtoTypeProperty = getDtoType;
export const getGraphqlTypeProperty = getGraphqlType;
export const getJavascriptModelTypeProperty = getJavascriptModelType;
export const getPropertyColumnDataType = getColumnDataType;
export const getPropertyJavascriptCreateType = getJavascriptCreateType;
export const getPropertyJavascriptDeleteType = getJavascriptDeleteType;
export const getPropertyJavascriptResponseType = getJavascriptResponseType;
export const getPropertyJavascriptType = getJavascriptType;
export const getPropertyJavascriptUpdateType = getJavascriptUpdateType;
export const getReferenceActionsProperty = getReferenceActions;
export const getReferenceKeyProperty = getReferenceKey;
export const getSwaggerTypeProperty = getSwaggerType;
