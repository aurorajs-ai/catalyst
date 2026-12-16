/**
 * Array-level property filter functions. Each takes Property[] and returns a filtered subset.
 * Built on composable primitives so identical filter chains share implementation.
 *
 * Also re-exports schema-level helpers (e.g. display-field resolvers) under the
 * same namespace so templates can reach them via `it.filters.<name>`.
 */
import { v4 as uuidv4, v5 as uuidv5 } from 'uuid';

import type { ExcludedLayer, ExcludedOperationsSource } from './excluded-operations.js';
import type { AdditionalApi, Property } from './model.js';

import { isPathAllowedByExclusions } from '../utils/path-allowed.js';
import { toCamelCase, toKebabCase } from '../utils/string-utils.js';
import { DELETED_AT_FIELD, DETAIL_MODE, TIMESTAMP_FIELDS } from './config.js';
import {
  excludedLayersOf,
  isAdditionalApiExcludedFromLayer,
  isExcludedFromEveryLayer,
  isExcludedFromLayer,
} from './excluded-operations.js';
import { getPropertyName, isAllowProperty, resolveFieldName } from './property-mappers.js';
import {
  isCreateOnly,
  isDrizzleColumn,
  isDrizzleManyRelation,
  isDrizzleManyToManyRelation,
  isDrizzleOneRelationInverse,
  isDrizzleOneRelationOwner,
  isMaskedReadProperty,
  isPivot,
  isReadOnly,
  isSecretProperty,
} from './property-predicates.js';
import { WidgetType } from './widget-type.js';

export {
  getAdditionalApiFileName,
  getClassNameAdditionalApi,
  getResolverNameAdditionalApi,
} from '../utils/additional-api.js';

export {
  type ColumnSizing,
  getColumnSizingForProperty,
} from './column-width.js';

export {
  getViewCardWidthClass,
  hasCustomFieldGroupTabs,
} from './custom-field-layout.js';

export { getDialogWidthClass } from './dialog-width.js';
export {
  displayFieldRelationsLiteral,
  getDisplayField,
  getDisplayFieldExpr,
  getDisplayFieldFirstIdentifier,
  getDisplayFieldRelations,
  templateToAngularInterpolation,
} from './display-field.js';

export { getEmbedParentFkProperty } from './embed-parent-fk.js';

export { isAdditionalApiExcludedFromLayer } from './excluded-operations.js';

export { getFormHtmlId } from './form-id.js';

export {
  getStandardOperationNames,
  type StandardOperationNames,
} from './operation-names.js';

export {
  getPivotFrontendExcludedFiles,
  getPivotFrontendKeptFiles,
  isPivotAggregate,
} from './pivot.js';

const excludeTimestamps = (p: Property) => !TIMESTAMP_FIELDS.includes(p.name);

const excludeDeletedAt = (p: Property) => !DELETED_AT_FIELD.includes(p.name);

const excludeOneToMany = (p: Property) =>
  p.relationship?.type !== 'one-to-many';

const excludeOneToOneWithoutField = (p: Property) =>
  !(p.relationship?.type === 'one-to-one' && !p.relationship.field);

const excludeManyToMany = (p: Property) =>
  p.relationship?.type !== 'many-to-many';

const excludeManyToOne = (p: Property) =>
  p.relationship?.type !== 'many-to-one';

/** Base filter: no timestamps, no one-to-many, no one-to-one without field */
function baseWriteFilter(props: Property[]): Property[] {
  return props
    .filter((p) => excludeTimestamps(p))
    .filter((p) => excludeOneToMany(p))
    .filter((p) => excludeOneToOneWithoutField(p));
}

/** Extends base filter with i18n internal field exclusions. */
function crudFilter(props: Property[], moduleName: string): Property[] {
  const camelModule = toCamelCase(moduleName);
  const allHaveI18n = props.some((p) => p.isI18n);

  return baseWriteFilter(props)
    .filter((p) => !p.isI18n || p.name !== 'id')
    .filter((p) => !p.isI18n || p.name !== 'rowId')
    .filter((p) => !p.isI18n || p.name !== `${camelModule}Id`)
    .filter((p) => !allHaveI18n || p.name !== 'availableLangs');
}

/** Filter for read-only queries (exclude deletedAt + relationships except 1:1 with field). */
function readQueryFilter(props: Property[]): Property[] {
  return props
    .filter((p) => excludeDeletedAt(p))
    .filter((p) => excludeOneToMany(p))
    .filter((p) => excludeManyToOne(p))
    .filter((p) => excludeManyToMany(p))
    .filter((p) => excludeOneToOneWithoutField(p));
}

export const hasProperties = (props: Property[]): boolean =>
  Array.isArray(props) && props.length > 0;

export const hasI18nProperties = (props: Property[]): boolean =>
  props?.some((p) => p.isI18n);

export const hasEnumProperties = (props: Property[]): boolean =>
  props?.some((p) => p.type === 'enum');

/**
 * Whether the aggregate declares at least one `createOnly: true` property
 * (add-create-only-property-semantics). Every write handler now declares its
 * `@ApplySchema` operation unconditionally (mandatory-schema-decorator-operation),
 * so this predicate no longer drives any backend decorator emission. Its two
 * remaining callers are the frontend form templates
 * (`__module_name__-form.component.ts.eta`, `__module_name__-form-embed.component.ts.eta`),
 * which use it to decide which controls to lock in `edit` mode — a genuinely
 * conditional question about the aggregate's own properties.
 */
export const hasCreateOnlyProperties = (props: Property[]): boolean =>
  Boolean(props?.some((p) => isCreateOnly(p)));

export const hasBooleanProperties = (props: Property[]): boolean =>
  props?.some((p) => p.type === 'boolean');

export const hasDateProperties = (props: Property[]): boolean =>
  props?.some((p) => p.type === 'date');

export const hasTimestampProperties = (props: Property[]): boolean =>
  props
    ?.filter((p) => excludeTimestamps(p))
    .some((p) => p.type === 'timestamp');

export const hasIndexProperties = (props: Property[]): boolean =>
  props?.some(
    (p) => (p.index === 'index' || p.index === 'unique') && !p.isI18n,
  );

export const hasIndexI18nProperties = (props: Property[]): boolean =>
  props?.some((p) => (p.index === 'index' || p.index === 'unique') && p.isI18n);

export const hasPivotProperties = (props: Property[]): boolean =>
  props?.some((p) => isPivot(p));

export const hasCompositePrimaryKeys = (props: Property[]): boolean =>
  props.filter((p) => p.primaryKey).length > 1;

/**
 * True when at least one property owns a physical FK column — many-to-one or
 * one-to-one (successor of `hasForeignKeyDecoratorProperties`, which decided
 * whether the Sequelize model imported the `ForeignKey` decorator). In
 * Drizzle a FK is an inline `.references(...)` on the column itself, so this
 * decides whether the schema template adds that modifier — no import needed.
 */
export const hasDrizzleForeignKeyColumnProperties = (
  props: Property[],
): boolean =>
  props?.some(
    (p) =>
      (isDrizzleColumn(p) && p.relationship?.type === 'one-to-one') ||
      (isDrizzleColumn(p) && p.relationship?.type === 'many-to-one'),
  );

export const hasDrizzleManyToManyRelationProperties = (
  props: Property[],
): boolean => props?.some((p) => isDrizzleManyToManyRelation(p));

export const hasDrizzleManyRelationProperties = (props: Property[]): boolean =>
  props?.some((p) => isDrizzleManyRelation(p));

export const hasDrizzleOneRelationInverseProperties = (
  props: Property[],
): boolean => props?.some((p) => isDrizzleOneRelationInverse(p));

export const hasDrizzleOneRelationOwnerProperties = (
  props: Property[],
): boolean => props?.some((p) => isDrizzleOneRelationOwner(p));

export const getI18nProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.isI18n);

/**
 * `getI18nProperties` minus masked-on-read types (`password`/`secret`/`encrypted`) — the queryable
 * translated field list a `table`-i18n read handler passes to `rewriteI18nFieldReferences`
 * (i18n-table-search-and-sort, design D9/D11). `i18nFieldNames` (the flatten's own list, see
 * `getI18nTableRelations`) keeps every translated field regardless of masking — masking happens
 * later, in `@Format` — so this is a DIFFERENT list, not a narrower alias of it. The root case
 * (this helper) and the relation case (`getI18nTableRelations`) both call it, so the two lists
 * cannot drift apart.
 */
export const getQueryableI18nFieldNames = (props: Property[]): string[] =>
  getI18nProperties(props)
    .filter((p) => !isMaskedReadProperty(p))
    .map((p) => toCamelCase(getPropertyName(p)));

export const getNotI18nProperties = (props: Property[]): Property[] =>
  props?.filter((p) => !p.isI18n);

/** Filter types a generated column can declare; mirrors `COLUMN_FILTER_TYPE` of `@aurora` minus `relation`. */
export type ColumnFilterType =
  | 'boolean'
  | 'date'
  | 'dateTime'
  | 'enum'
  | 'enumArray'
  | 'number'
  | 'text'
  | 'textArray';

const NUMBER_FILTER_TYPES: ReadonlySet<string> = new Set(['bigint', 'decimal', 'float', 'int', 'smallint']);
const TEXT_FILTER_TYPES: ReadonlySet<string> = new Set(['char', 'text', 'varchar']);
const SAME_NAME_FILTER_TYPES: ReadonlySet<string> = new Set(['boolean', 'date', 'dateTime', 'enum']);

/**
 * The single YAML type to column filter type mapping. `null` means the column is not
 * filterable (json, blob, id, timestamp, arrays of anything but enum/varchar). Relation
 * columns are decided by the columns template, which owns the FK branch.
 */
export function getColumnFilterType(property: Property): ColumnFilterType | null {
  if (NUMBER_FILTER_TYPES.has(property.type)) return 'number';
  if (TEXT_FILTER_TYPES.has(property.type)) return 'text';
  if (SAME_NAME_FILTER_TYPES.has(property.type)) return property.type as ColumnFilterType;
  if (property.type !== 'array') return null;
  if (property.arrayOptions?.type === 'enum') return 'enumArray';
  return property.arrayOptions?.type === 'varchar' ? 'textArray' : null;
}

export const getEnumProperties = (props: Property[]): Property[] =>
  props?.filter(
    (p) =>
      p.type === 'enum' ||
      (p.type === 'array' && p.arrayOptions?.type === 'enum'),
  );

export const getBooleanProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.type === 'boolean');

export const getTimestampProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => excludeTimestamps(p))
    .filter((p) => p.type === 'timestamp');

export const getDecimalProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.type === 'decimal');

export const getIntegerProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.type === 'int');

export const getIntegerUnsignedProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.type === 'int' && p.unsigned);

export const getMaxLengthProperties = (props: Property[]): Property[] =>
  props?.filter((p) => Boolean(p.maxLength));

export const getMinLengthProperties = (props: Property[]): Property[] =>
  props?.filter((p) => Boolean(p.minLength));

// isI18n columns never live on the base table under `i18nStrategy: 'table'`
// (they move to the `<agg>_i18n` companion table) — an index built from this
// list feeds the BASE table's Drizzle schema, so it must exclude them the
// same way `hasIndexProperties` already does, or the emitted index references
// a column that doesn't exist on that table.
export const getIndexesProperties = (props: Property[]): Property[] =>
  props?.filter((p) => p.index && !p.isI18n);

export const getPrimaryKeyProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => p.primaryKey)
    .filter((p, i, arr) => arr.findIndex((o) => o.name === p.name) === i);

/** The aggregate's tenant-scoping column, as resolved by {@link getTenantProperty}. */
export interface TenantProperty {
  /** Whether the column holds a SET of tenants (`overlap`) vs a single value (`in`). */
  isArray: boolean;
  /** The property's declared name — `tenantId` or `tenantIds`. */
  name: string;
  /**
   * Whether the column is nullable (item B, add-tenant-scope-decorators). A NULL tenant
   * value means "visible to all tenants" — `@TenantConstraint({ nullable: true })` emits the
   * `isNull`-guarded disjunction instead of the bare predicate.
   */
  nullable: boolean;
}

/**
 * Resolves a `hasTenant: true` aggregate's tenant-scoping property (design D8,
 * add-tenant-scope-decorators). Matches by EXACT name, `tenantId` checked
 * BEFORE `tenantIds` — never by prefix: `blueprint/message/message.module.yaml`
 * declares both `tenantIds` and `tenantRecipientIds`, and a prefix match would
 * resolve non-deterministically to whichever the schema happened to list
 * first, silently scoping the whole aggregate by the wrong column.
 *
 * The shape (`isArray`) is read from the property's declared `type`, never
 * guessed from its name — `type: 'array'` is the only signal.
 *
 * Returns `undefined` when neither name is declared; the CALLER (the
 * generation step that composes template data, not this file) is responsible
 * for aborting when a `hasTenant: true` module resolves nothing here — a file
 * of pure predicates must never throw mid-render.
 */
export function getTenantProperty(props: Property[]): TenantProperty | undefined {
  const byName = (name: string) => props?.find((p) => p.name === name);

  const scalar = byName('tenantId');
  if (scalar) {
    return { isArray: scalar.type === 'array', name: scalar.name, nullable: Boolean(scalar.nullable) };
  }

  const multi = byName('tenantIds');
  if (multi) {
    return { isArray: multi.type === 'array', name: multi.name, nullable: Boolean(multi.nullable) };
  }

  return undefined;
}

/**
 * The field-schema relation names of the properties declared
 * `relationship.traversableInTenantScope: true`, for the `allowedRelations` option of every emitted
 * `@TenantConstraint`. Named exactly as `buildFieldSchemaEntries` names its relation entries:
 * navigation side (`type: relationship`) by `toCamelCase(prop.name)`, FK side by `resolveFieldName`.
 */
export const getTraversableInTenantScopeRelations = (props: Property[]): string[] =>
  (props ?? [])
    .filter((p) => p.relationship?.traversableInTenantScope === true)
    .map((p) => (p.type === 'relationship' ? toCamelCase(p.name) : resolveFieldName(p)));

export const getValueObjectsProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => excludeOneToMany(p))
    .filter((p) => excludeOneToOneWithoutField(p));

export const getWithoutTimestampsProperties = (props: Property[]): Property[] =>
  props?.filter((p) => excludeTimestamps(p));

export const getWithoutDeletedAtProperties = (props: Property[]): Property[] =>
  props?.filter((p) => excludeDeletedAt(p));

export const getWithoutTimestampsWithoutRelationshipProperties = (
  props: Property[],
): Property[] =>
  props?.filter((p) => excludeTimestamps(p)).filter((p) => !p.relationship);

// Aggregate / Response / Seed / Mapper / Mock all share: exclude one-to-many and one-to-one without field.
const aggregateBaseFilter = (props: Property[]) =>
  props
    .filter((p) => excludeOneToMany(p))
    .filter((p) => excludeOneToOneWithoutField(p));

export const getAggregateProperties = aggregateBaseFilter;
export const getResponseProperties = aggregateBaseFilter;
export const getMapperProperties = aggregateBaseFilter;
export const getMockProperties = aggregateBaseFilter;

export const getSeedProperties = (props: Property[]): Property[] =>
  props
    .filter((p) => excludeTimestamps(p))
    .filter((p) => excludeOneToMany(p))
    .filter((p) => excludeOneToOneWithoutField(p));

export const getPropertiesWithRelationship = (props: Property[]): Property[] =>
  props?.filter((p) => Boolean(p.relationship));

export const getForeignRelationshipProperties = (
  props: Property[],
  boundedContextName: string,
): Property[] =>
  getPropertiesWithRelationship(props).filter(
    (p) => p.relationship?.modulePath?.split('/')[0] !== boundedContextName,
  );

export const getManyToManyRelationshipProperties = (
  props: Property[],
): Property[] => props?.filter((p) => p.relationship?.type === 'many-to-many');

/** Deduplicated relationship getters (avoid duplicate imports for same modulePath). */
function deduplicatedByRelationship(
  props: Property[],
  type: string,
): Property[] {
  return props
    .filter(
      (p, i, self) =>
        i ===
        self.findIndex(
          (t) =>
            t.relationship?.modulePath === p.relationship?.modulePath &&
            t.relationship?.aggregateName === p.relationship?.aggregateName,
        ),
    )
    .filter((p) => p.relationship?.type === type);
}

export const getWithImportRelationshipOneToOneProperties = (
  props: Property[],
) => deduplicatedByRelationship(props, 'one-to-one');

export const getWithImportRelationshipManyToOneProperties = (
  props: Property[],
) => deduplicatedByRelationship(props, 'many-to-one');

export const getWithImportRelationshipOneToManyProperties = (
  props: Property[],
) => deduplicatedByRelationship(props, 'one-to-many');

export const getWithImportRelationshipManyToManyProperties = (
  props: Property[],
) => deduplicatedByRelationship(props, 'many-to-many');

export const getWithRelationshipOneToOneProperties = (props: Property[]) =>
  props?.filter((p) => p.relationship?.type === 'one-to-one');

export const getWithRelationshipOneToOneWithFieldProperties = (
  props: Property[],
) =>
  getWithRelationshipOneToOneProperties(props).filter((p) =>
    Boolean(p.relationship?.field),
  );

export const getWithRelationshipOneToOneWithoutFieldProperties = (
  props: Property[],
) =>
  getWithRelationshipOneToOneProperties(props).filter(
    (p) => !p.relationship?.field,
  );

export const getWithRelationshipManyToOneProperties = (props: Property[]) =>
  props?.filter((p) => p.relationship?.type === 'many-to-one');

/**
 * True when a relationship property owns a physical FK column reachable by
 * fetching the target's display value: many-to-one, or one-to-one WITH
 * `field` (BelongsTo — the inverse HasOne nav has no `field` and no column).
 * SINGLE source of truth for "does this property need its target requested
 * via the Aurora Query DSL `relations` node" — the frontend columns,
 * resolver and list templates all consult this instead of each re-deriving
 * the same check (T-122: resolver/list only recognized many-to-one, so a
 * one-to-one+field column from `columns.ts` was never actually requested
 * from the server and rendered blank).
 */
export const isForeignKeyRelationshipProperty = (p: Property): boolean =>
  p.relationship?.type === 'many-to-one' ||
  (p.relationship?.type === 'one-to-one' && Boolean(p.relationship.field));

export const getWithForeignKeyRelationshipProperties = (
  props: Property[],
) => props?.filter((p) => isForeignKeyRelationshipProperty(p));

export const hasForeignKeyRelationshipProperties = (
  props: Property[],
): boolean => Boolean(getWithForeignKeyRelationshipProperties(props)?.length);

export const getWithRelationshipOneToManyProperties = (props: Property[]) =>
  props?.filter((p) => p.relationship?.type === 'one-to-many');

export const getPrimaryKeyPropertiesFromPivotTable = (props: Property[]) =>
  hasPivotProperties(props) ? getPrimaryKeyProperties(props) : [];

export const getCreateControllerProperties = crudFilter;
export const getUpdateControllerProperties = crudFilter;
export const getCreateServiceProperties = crudFilter;
export const getUpdateServiceProperties = crudFilter;
export const getUpsertServiceProperties = crudFilter;
export const getTestProperties = crudFilter;
export const getNotNullableProperties = (
  props: Property[],
  moduleName: string,
) =>
  crudFilter(
    props.filter((p) => p.nullable === false),
    moduleName,
  );

export const getLengthProperties = (props: Property[], moduleName: string) =>
  crudFilter(
    props.filter((p) => p.length !== undefined && p.length > 0),
    moduleName,
  );

/** createItemsService: same as crud but without availableLangs exclusion. */
export function getCreateItemsServiceProperties(
  props: Property[],
  moduleName: string,
): Property[] {
  const camelModule = toCamelCase(moduleName);
  return baseWriteFilter(props)
    .filter((p) => !p.isI18n || p.name !== 'id')
    .filter((p) => !p.isI18n || p.name !== 'rowId')
    .filter((p) => !p.isI18n || p.name !== `${camelModule}Id`);
}

// Command/Handler: same as baseWriteFilter (no i18n exclusions needed).
export const getCreateCommandProperties = baseWriteFilter;
export const getUpdateCommandProperties = baseWriteFilter;
export const getUpsertCommandProperties = baseWriteFilter;
export const getCreateCommandHandlerProperties = baseWriteFilter;
export const getUpdateCommandHandlerProperties = baseWriteFilter;
export const getUpsertCommandHandlerProperties = baseWriteFilter;

// Event properties: same as aggregate (no timestamps filter).
export const getCreatedEventProperties = aggregateBaseFilter;
export const getUpdatedEventProperties = aggregateBaseFilter;
export const getDeletedEventProperties = aggregateBaseFilter;

export const getGraphqlProperties = (props: Property[]): Property[] => props;

export const getGraphqlInputProperties = (props: Property[]): Property[] =>
  props?.filter((p) => excludeTimestamps(p));

export const getDtoProperties = (props: Property[]): Property[] => props;

export const getDtoInputProperties = (props: Property[]): Property[] =>
  props?.filter((p) => excludeTimestamps(p));

export const getPostmanGraphqlCreateMutationProperties = crudFilter;
export const getPostmanGraphqlCreateVariablesProperties = crudFilter;

export const getPostmanGraphqlGetQueryProperties = readQueryFilter;
export const getPostmanGraphqlFindQueryProperties = readQueryFilter;
export const getPostmanGraphqlFindByIdQueryProperties = readQueryFilter;
export const getPostmanGraphqlUpdateMutationProperties = readQueryFilter;
export const getPostmanGraphqlDeleteMutationProperties = readQueryFilter;

export function getPostmanGraphqlUpdateVariablesProperties(
  props: Property[],
  moduleName: string,
): Property[] {
  return crudFilter(props, moduleName);
}

export const getPostmanRestCreateProperties = baseWriteFilter;
export const getPostmanRestUpdateProperties = baseWriteFilter;

export function getI18nSearchableProperties(
  props: Property[],
  avoid: string[] = [],
): Property[] {
  return props
    .filter((p) => p.isI18n)
    .filter(
      (p) =>
        p.name !== 'id' &&
        p.name !== 'langId' &&
        !TIMESTAMP_FIELDS.includes(p.name) &&
        !avoid.includes(p.name),
    );
}

export const getGridFieldsProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => excludeTimestamps(p))
    .filter(
      (p) =>
        p.name !== 'availableLangs' && p.name !== 'meta' && p.name !== 'id',
    )
    .filter((p) => !p.widget?.isListHidden);

export const getFormDetailFieldsProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => excludeTimestamps(p))
    .filter((p) => excludeOneToOneWithoutField(p))
    .filter((p) => p.name !== 'id')
    .filter((p) => p.name !== 'rowId')
    .filter((p) => !p.widget?.isDetailHidden)
    .filter((p) => !isSecretProperty(p))
    .filter((p) => !isReadOnly(p))
    .sort((a, b) => {
      const va = a.widget?.detailSort ?? Number.POSITIVE_INFINITY;
      const vb = b.widget?.detailSort ?? Number.POSITIVE_INFINITY;
      return va - vb;
    });

/**
 * Scalar property types with a `dispatchField` branch (`partials/form/form-body.eta`)
 * that fires independent of `widget.type`.
 */
const FORM_SCALAR_DISPATCH_TYPES = new Set([
  'bigint',
  'boolean',
  'char',
  'date',
  'dateTime',
  'decimal',
  'encrypted',
  'enum',
  'float',
  'int',
  'password',
  'smallint',
  'text',
  'timestamp',
  'varchar',
]);

/**
 * Widget types with a `dispatchField` branch, independent of `property.type`.
 * The union of `WidgetType` minus `GRID_ELEMENTS_MANAGER` (excluded upstream,
 * before dispatch is ever consulted — see {@link isFormFieldRenderable}).
 */
const FORM_WIDGET_DISPATCH_TYPES = new Set<WidgetType>([
  WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
  WidgetType.ASYNC_SEARCH_SELECT,
  WidgetType.COLOR_PICKER,
  WidgetType.DIALOG_STRING_LIST,
  WidgetType.GRID_SELECT_ELEMENT,
  WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS,
  WidgetType.INLINE_STRING_LIST,
  WidgetType.MULTIPLE_SEARCH_SELECT,
  WidgetType.MULTIPLE_SELECT,
  WidgetType.SEARCH_SELECT,
  WidgetType.SELECT,
]);

/**
 * True when `dispatchField` (`partials/form/form-body.eta`) has a branch
 * matching this property — i.e. the property, once it reaches the form
 * body's dispatch step, emits actual markup instead of the empty string.
 * Widget branches are checked first, mirroring `dispatchField`'s own
 * if/else order: a widget hit shadows the scalar-type branches.
 */
export function hasFormFieldDispatchBranch(property: Property): boolean {
  const widgetType = property.widget?.type;
  if (widgetType && FORM_WIDGET_DISPATCH_TYPES.has(widgetType)) return true;
  if (property.type === 'array') return property.arrayOptions?.type === 'enum';
  return FORM_SCALAR_DISPATCH_TYPES.has(property.type);
}

/** True for the two relation widgets that render as a section card, not a control. */
export const isRelationSectionProperty = (p: Property): boolean =>
  p.widget?.type === WidgetType.GRID_ELEMENTS_MANAGER ||
  p.widget?.type === WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS;

/**
 * The SINGLE source of truth for "this property emits markup inside the
 * form" (harden-frontend-form-field-emission-parity). Combines the gate
 * `form-body.eta` applies BEFORE dispatch (allowlist, bare-id, the two
 * detail-shell-only widgets) with {@link hasFormFieldDispatchBranch} — the
 * dispatch step itself. Both `form-body.eta`'s `isRenderableField` and the
 * form component templates' `renderedFields`/`relationalFields` MUST consume
 * this one predicate: before this change each side re-implemented its own
 * subset, and a one-to-many relationship property with no widget (allowed
 * through the component templates' narrower filter, rejected by
 * `isAllowProperty`'s one-to-many default here) passed one side and not the
 * other — the component declared imports (`FormField`, `ValidationMessagePipe`,
 * `HlmFieldImports`) for a `<form>` that rendered nothing.
 */
export function isFormFieldRenderable(
  moduleName: string,
  property: Property,
): boolean {
  if (!isAllowProperty(moduleName, property)) return false;
  if (property.type === 'id' && !property.widget) return false;
  if (isRelationSectionProperty(property)) return false;

  return hasFormFieldDispatchBranch(property);
}

/**
 * SPEC-12: returns the visible+sorted form fields belonging to a single tab.
 * Builds on `getFormDetailFieldsProperties` (which already excludes timestamps,
 * id, rowId, and `widget.isDetailHidden`) and further restricts to fields whose
 * `widget.tab` matches the given id. Match is exact and case-sensitive.
 */
export const getFormDetailFieldsPropertiesForTab = (
  props: Property[],
  tabId: string,
): Property[] =>
  getFormDetailFieldsProperties(props).filter((p) => p.widget?.tab === tabId);

/**
 * A form tab. `fields` tabs hold form controls (rendered by `form-body.eta`
 * inside the `<form>`); `relations` tabs hold only `grid-elements-manager` /
 * `grid-select-multiple-elements` sections, which the detail shell projects
 * into the form component OUTSIDE the `<form>`.
 */
export type FormTabKind = 'fields' | 'relations';

export interface FormTab {
  id: string;
  kind: FormTabKind;
}

const tabIdOf = (p: Property): string | undefined => {
  const tabId = p.widget?.tab;
  return typeof tabId === 'string' && tabId.length > 0 ? tabId : undefined;
};

/**
 * The SINGLE source of truth for the form's tab strip: unique tab ids in
 * first-appearance order across the visible form properties (after the
 * `detailSort` sort of {@link getFormDetailFieldsProperties}), each marked
 * `relations` when every property of the tab is a relation section and
 * `fields` otherwise. A mix is rejected by the handler (see
 * {@link getMixedFormTabIds}). Empty when no property declares `widget.tab`.
 *
 * `embed: true` is the `form-embed` view: relation sections have no shell
 * there, so relation tabs are dropped.
 */
export const getFormTabs = (
  props: Property[],
  options: { embed?: boolean } = {},
): FormTab[] => {
  const hasFields = new Map<string, boolean>();
  for (const p of getFormDetailFieldsProperties(props)) {
    const tabId = tabIdOf(p);
    if (tabId === undefined) continue;
    hasFields.set(
      tabId,
      (hasFields.get(tabId) ?? false) || !isRelationSectionProperty(p),
    );
  }

  const tabs: FormTab[] = [...hasFields].map(([id, fields]) => ({
    id,
    kind: fields ? 'fields' : 'relations',
  }));

  return options.embed ? tabs.filter((t) => t.kind === 'fields') : tabs;
};

/**
 * SPEC-12: returns the ordered list of unique tab ids in first-appearance
 * order across the visible form fields. Empty when no field declares
 * `widget.tab`. Relation tabs are included — see {@link getFormTabs}.
 */
export const getTabsFromProperties = (props: Property[]): string[] =>
  getFormTabs(props).map((t) => t.id);

/**
 * SPEC-12: true when at least one visible form field declares a non-empty
 * `widget.tab`. With `embed: true` only field tabs count.
 */
export const hasFormTabsProperties = (
  props: Property[],
  options: { embed?: boolean } = {},
): boolean => getFormTabs(props, options).length > 0;

/**
 * The tab the form opens on: the first tab with fields (a relation tab is
 * hidden in create mode and has nothing to validate), falling back to the
 * first tab when none has fields. Undefined when there are no tabs.
 */
export const getInitialFormTabId = (props: Property[]): string | undefined => {
  const tabs = getFormTabs(props);
  return (tabs.find((t) => t.kind === 'fields') ?? tabs[0])?.id;
};

/**
 * The relation tab a relation section is projected into: its `widget.tab`
 * when that tab is a `relations` tab, undefined otherwise (no tab; a tab
 * shared with fields never reaches generation, the handler rejects it).
 */
export const getRelationTabId = (
  props: Property[],
  property: Property,
): string | undefined => {
  if (!isRelationSectionProperty(property)) return undefined;
  const tabId = tabIdOf(property);
  if (tabId === undefined) return undefined;
  return getFormTabs(props).find((t) => t.id === tabId)?.kind === 'relations'
    ? tabId
    : undefined;
};

/** Tabs that hold both form fields and relation sections; `validateMixedFormTabs` rejects them. */
export const getMixedFormTabIds = (props: Property[]): string[] => {
  const visible = getFormDetailFieldsProperties(props);
  return getFormTabs(props)
    .filter(
      (t) =>
        t.kind === 'fields' &&
        visible.some((p) => tabIdOf(p) === t.id && isRelationSectionProperty(p)),
    )
    .map((t) => t.id);
};

/**
 * The set of properties the form body ACTUALLY emits, tab dimension included.
 * `form-body.eta`'s tabbed branch draws fields GROUPED PER TAB
 * (`getFormDetailFieldsPropertiesForTab`), so a renderable field with no
 * `widget.tab` — or one naming a tab the aggregate does not declare — gets no
 * control there. The form component templates gate their conditional imports
 * on this set: counting such a field would import (`HlmSwitchImports`, …) for
 * a control that never renders. With `useFormTabs` false the tab dimension
 * does not apply and this is the plain {@link isFormFieldRenderable} filter.
 */
export function getEmittedFormFields(
  moduleName: string,
  props: Property[],
  useFormTabs: boolean,
): Property[] {
  const renderable = getFormDetailFieldsProperties(props).filter((p) =>
    isFormFieldRenderable(moduleName, p),
  );
  if (!useFormTabs) return renderable;

  const tabIds = new Set(getTabsFromProperties(props));
  return renderable.filter(
    (p) => typeof p.widget?.tab === 'string' && tabIds.has(p.widget.tab),
  );
}

/**
 * The properties ONE tab actually emits — the source of `tabMeta.fieldNames`
 * in both form templates, which feeds `<tab>HasErrors()` and
 * `findFirstTabWithErrors()`. It consults {@link isFormFieldRenderable}, the
 * same predicate `form-body.eta` dispatches through, so a tab never reports
 * an error for a control the user cannot see: a property with no dispatch
 * branch (a bare `jsonb`, say) and a `GRID_SELECT_MULTIPLE_ELEMENTS` widget
 * (which renders outside the form, in the detail shell) are both excluded.
 */
export const getEmittedFormFieldsForTab = (
  moduleName: string,
  props: Property[],
  tabId: string,
): Property[] =>
  getFormDetailFieldsPropertiesForTab(props, tabId).filter((p) =>
    isFormFieldRenderable(moduleName, p),
  );

export const getFormGroupFieldsProperties = (props: Property[]): Property[] =>
  props
    ?.filter((p) => excludeTimestamps(p))
    .filter((p) => excludeOneToOneWithoutField(p))
    .filter(
      (p) =>
        p.name !== 'availableLangs' && p.name !== 'rowId' && p.name !== 'meta',
    )
    .filter((p) => !isSecretProperty(p))
    .filter((p) => !isReadOnly(p));

export const getFormGroupFieldsIsNotI18nProperties = (
  props: Property[],
): Property[] => getFormGroupFieldsProperties(props).filter((p) => !p.isI18n);

const byWidget = (type: WidgetType) => (props: Property[]) =>
  props?.filter((p) => p.widget?.type === type);

export const getSelectWidgetsProperties = byWidget(WidgetType.SELECT);
export const getMultipleSelectWidgetsProperties = byWidget(
  WidgetType.MULTIPLE_SELECT,
);
export const getAsyncMultipleSearchSelectWidgetsProperties = byWidget(
  WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
);
export const getAsyncSearchSelectWidgetsProperties = byWidget(
  WidgetType.ASYNC_SEARCH_SELECT,
);
export const getGridSelectElementWidgetsProperties = byWidget(
  WidgetType.GRID_SELECT_ELEMENT,
);
export const getGridSelectMultipleElementsWidgetsProperties = byWidget(
  WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS,
);
export const getGridElementsManagerWidgetsProperties = byWidget(
  WidgetType.GRID_ELEMENTS_MANAGER,
);

export const getWidgetsProperties = (props: Property[]): Property[] =>
  props?.filter((p) => Boolean(p.widget?.type));

export const hasSelectWidgetsProperties = (props: Property[]): boolean =>
  props?.some((p) => p.widget?.type === WidgetType.SELECT);

export const hasAsyncMultipleSearchSelectWidgetProperty = (
  props: Property[],
): boolean =>
  props?.some(
    (p) => p.widget?.type === WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT,
  );

export const countWidgetsProperties = (props: Property[]): number =>
  getWidgetsProperties(props).length;

export const countSelectElementWidgetsProperties = (
  props: Property[],
): number => getSelectWidgetsProperties(props).length;

export const countMultipleSelectElementWidgetsProperties = (
  props: Property[],
): number => getMultipleSelectWidgetsProperties(props).length;

export const countGridSelectElementWidgetsProperties = (
  props: Property[],
): number => getGridSelectElementWidgetsProperties(props).length;

export const countGridSelectMultipleElementsWidgetsProperties = (
  props: Property[],
): number => getGridSelectMultipleElementsWidgetsProperties(props).length;

export const countGridElementsManagerWidgetsProperties = (
  props: Property[],
): number => getGridElementsManagerWidgetsProperties(props).length;

export const countAsyncMultipleSearchSelectWidgetProperty = (
  props: Property[],
): number => getAsyncMultipleSearchSelectWidgetsProperties(props).length;

function getIdPropertyImports(p: Property): string[] {
  const webType = p.widget?.type;
  if (webType === WidgetType.SELECT) return ['MatSelectModule'];
  if (webType === WidgetType.GRID_SELECT_ELEMENT)
    return ['GridSelectElementModule'];
  return [];
}

function getRelationshipPropertyImports(p: Property): string[] {
  const webType = p.widget?.type;
  if (webType === WidgetType.ASYNC_MULTIPLE_SEARCH_SELECT) {
    return [
      'HasValidatorPipe',
      'MatSelectAddSelectedDirective',
      'MatSelectModule',
      'NgxMatSelectSearchModule',
      'ScrollEndDirective',
    ];
  }

  if (webType === WidgetType.GRID_ELEMENTS_MANAGER)
    return ['GridElementsManagerModule'];
  if (webType === WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS)
    return ['GridSelectMultipleElementsModule'];
  return [];
}

function getPropertyImports(p: Property): string[] {
  switch (p.type) {
    case 'array': {
      return p.arrayOptions?.type === 'enum' ? ['MatSelectModule'] : [];
    }

    case 'boolean': {
      return ['MatCheckboxModule'];
    }

    case 'date': {
      return ['MatDatepickerModule'];
    }

    case 'dateTime': {
      return ['AuDatetimePickerComponent'];
    }

    case 'enum': {
      return ['MatSelectModule'];
    }

    case 'id': {
      return getIdPropertyImports(p);
    }

    case 'relationship': {
      return getRelationshipPropertyImports(p);
    }

    case 'timestamp': {
      // timestamp is now a numeric epoch — no date/time picker import needed.
      return [];
    }

    default: {
      return [];
    }
  }
}

export function getImportWidgetsManagerProperties(
  props: Property[],
  sortImports: boolean,
): string[] {
  const imports = new Set<string>();

  if (hasI18nProperties(props)) imports.add('FlagLangComponent');

  for (const p of props) {
    if (TIMESTAMP_FIELDS.includes(p.name)) continue;
    for (const imp of getPropertyImports(p)) imports.add(imp);
  }

  const arr = [...imports];
  if (sortImports) arr.sort();
  return arr;
}

// Aliases: templates call these with the longer "WithRelationship" / "WithoutRelationship" naming.
export const getWithRelationshipOneToOneWithRelationshipFieldProperties =
  getWithRelationshipOneToOneWithFieldProperties;
export const getWithRelationshipOneToOneWithoutRelationshipFieldProperties =
  getWithRelationshipOneToOneWithoutFieldProperties;

/** Removes newlines and collapses extra spaces into a single line. */
export function singleLine(text: string): string {
  // eslint-disable-next-line unicorn/prefer-string-replace-all
  return text.replace(/\n/g, '').replace(/\s+/g, ' ').trim();
}

/** Escapes single quotes and backslashes for use in single-quoted string literals. */
export function escapeSingleQuotes(text: string): string {
  // eslint-disable-next-line unicorn/prefer-string-replace-all
  return text.replace(/\\/g, String.raw`\\`).replace(/'/g, String.raw`\'`);
}

/** Generates a random UUID v4. */
export function uuid(seed?: string): string {
  if (seed) {
    const uuidSpaceName = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';
    return uuidv5(seed, uuidSpaceName);
  }

  return uuidv4();
}

/** Wraps a string in escaped quotes for Postman JSON bodies. */
export function postmanQuotes(value: string): string {
  return String.raw`\"` + value + String.raw`\"`;
}

/**
 * The additional APIs of one kind the given layer still emits: the SDL passes
 * `graphql`, the frontend document and its collision guard pass `ui`. The
 * layer is required so a forgotten call site fails at the change instead of
 * silently keeping every entry.
 */
export function getAdditionalApiQueries(
  apis: AdditionalApi[],
  layer: ExcludedLayer,
): AdditionalApi[] {
  if (!Array.isArray(apis)) return [];
  return apis.filter((api) => api.resolverType === 'query' && !isAdditionalApiExcludedFromLayer(api, layer));
}

export function getAdditionalApiMutations(
  apis: AdditionalApi[],
  layer: ExcludedLayer,
): AdditionalApi[] {
  if (!Array.isArray(apis)) return [];
  return apis.filter((api) => api.resolverType === 'mutation' && !isAdditionalApiExcludedFromLayer(api, layer));
}

export function hasAdditionalApiQueries(apis: AdditionalApi[], layer: ExcludedLayer): boolean {
  return getAdditionalApiQueries(apis, layer).length > 0;
}

export function hasAdditionalApiMutations(apis: AdditionalApi[], layer: ExcludedLayer): boolean {
  return getAdditionalApiMutations(apis, layer).length > 0;
}

/**
 * With a layer: true when the operation is excluded from that layer. Without
 * one: true when it is excluded from EVERY layer it has — what a guard that
 * needs the operation gone entirely must ask (a partial exclusion leaves part
 * of its surface emitted). Handles a missing or empty list gracefully.
 *
 * Templates call: it.filters.isOperationExcluded(it.schema, 'delete') — the
 * frontend gates add the layer: it.filters.isOperationExcluded(it.schema, 'create', 'ui')
 */
export function isOperationExcluded(
  schema: ExcludedOperationsSource,
  operation: string,
  layer?: ExcludedLayer,
): boolean {
  const layers = excludedLayersOf(schema);

  return layer === undefined
    ? isExcludedFromEveryLayer(layers, operation)
    : isExcludedFromLayer(layers, operation, layer);
}

/**
 * Suffix-match a bare file name against the module's excludedFiles list.
 * Returns true when the file is NOT excluded (i.e. it SHALL be emitted /
 * re-exported). Mirrors the endsWith semantics of isFilePathAllowed, but takes a
 * bare file name (e.g. 'user-detail.component.ts') because frontend barrel
 * templates only know the bare name, not the full repo-relative path.
 *
 * The anchor `endsWith('/' + fileName)` prevents false positives between names
 * where one is a textual suffix of another (e.g. 'list.component.ts' vs
 * 'user-list.component.ts').
 *
 * Templates call: it.filters.isAllowFile('user-detail.component.ts', it.schema.excludedFiles)
 */
export function isAllowFile(
  fileName: string,
  excludedFiles?: string[],
): boolean {
  if (!excludedFiles || excludedFiles.length === 0) return true;
  return !excludedFiles.some(
    (excluded) => excluded === fileName || excluded.endsWith(`/${fileName}`),
  );
}

/**
 * Whether `<mod>-form.component.ts` is emitted for this module — the ONE
 * shared predicate BOTH the file emitter (`front.handler.ts`, which folds
 * this into `options.excludedFiles` before the template walk) and the
 * features barrel (`features/index.ts.eta`) must consume, so the two can
 * never disagree again.
 *
 * Measured divergence (harden-generator-emission-contract, section 5
 * follow-up #7 amendment): the follow-up added the dialog/create/updateById
 * condition below to the file emitter ONLY. The barrel kept calling
 * `isAllowFile` directly, which only sees the module's own declared
 * `excludedFiles` — so a dialog-mode module with both `create` and
 * `updateById` excluded got a barrel that `export * from` a file the
 * generator never wrote, breaking the frontend build.
 *
 * `<mod>-form.component.ts` is NOT emitted when:
 *  - it appears in the module's own `excludedFiles` (author opted out); OR
 *  - `front.detailMode: dialog` AND both `create` and `updateById` are
 *    excluded — no affordance is left to open the dialog the form would
 *    have been embedded in (mirrors the list template's `dialogEmitted`
 *    derivation); OR
 *  - the detail is read-only (`isReadOnlyDetail`) — it shows the record, so
 *    there is no form to host.
 */
export function isFormComponentEmitted(
  schema: ExcludedOperationsSource & {
    excludedFiles?: string[];
    front?: { detailMode?: string };
    moduleName: string;
  },
): boolean {
  const modKebab = toKebabCase(schema.moduleName);
  if (!isAllowFile(`${modKebab}-form.component.ts`, schema.excludedFiles)) {
    return false;
  }

  // A read-only detail shows the record without a form.
  if (isReadOnlyDetail(schema)) return false;

  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) {
    const createExcluded = isOperationExcluded(schema, 'create', 'ui');
    const updateByIdExcluded = isOperationExcluded(schema, 'updateById', 'ui');
    if (createExcluded && updateByIdExcluded) return false;

    // Without `findById` the list drops its aggregate shell (see
    // `isDetailAvailable`), so no dialog opens and the form has no consumer.
    if (!isDetailAvailable(schema)) return false;
  }

  return true;
}

/**
 * Whether the detail side of the module can exist: `findById` is not excluded
 * from the `ui` layer. `<MOD>_DETAIL_CONFIG` omits `queryObject` otherwise, and
 * `useGraphqlDetail` / `useAggregateShell` require it, so nothing built on the
 * detail config compiles. The New and Edit affordances, the detail component
 * and its routes all depend on it.
 */
export function isDetailAvailable(schema: ExcludedOperationsSource): boolean {
  return !isOperationExcluded(schema, 'findById', 'ui');
}

/**
 * Whether the row actions menu has at least one entry: `deleteById`, `updateById` with the detail
 * side available (Edit opens it), or a read-only detail (View opens it). The list
 * template, the file planner and the features barrel share this predicate for
 * the actions column, `<mod>-list-actions-cell.component.ts` and its export.
 * The cell template keeps its own gates to hide each item.
 */
export function hasRowActions(
  schema: ExcludedOperationsSource & {
    excludedFiles?: string[];
    front?: { detailMode?: string };
    moduleName: string;
  },
): boolean {
  return (
    !isOperationExcluded(schema, 'deleteById', 'ui') ||
    (!isOperationExcluded(schema, 'updateById', 'ui') && isDetailAvailable(schema)) ||
    isReadOnlyDetail(schema)
  );
}

/**
 * Whether `<mod>-list.component.ts` is emitted. `<MOD>_LIST_CONFIG` omits
 * `queryPagination` when `paginate` is excluded from the `ui` layer, and
 * `useGraphqlList` requires it, so the list component would not compile. The
 * features barrel and the file planner share this predicate.
 */
export function isListComponentEmitted(
  schema: ExcludedOperationsSource & { excludedFiles?: string[]; moduleName: string },
): boolean {
  const modKebab = toKebabCase(schema.moduleName);

  return (
    isAllowFile(`${modKebab}-list.component.ts`, schema.excludedFiles) &&
    !isOperationExcluded(schema, 'paginate', 'ui')
  );
}

/**
 * Whether `<mod>-detail.component.ts` is emitted: view mode only (dialog mode
 * has no detail shell) and only while `findById` is not excluded from `ui`.
 */
export function isDetailComponentEmitted(
  schema: ExcludedOperationsSource & {
    excludedFiles?: string[];
    front?: { detailMode?: string };
    moduleName: string;
  },
): boolean {
  if (schema.front?.detailMode === DETAIL_MODE.DIALOG) return false;

  const modKebab = toKebabCase(schema.moduleName);

  return isAllowFile(`${modKebab}-detail.component.ts`, schema.excludedFiles) && isDetailAvailable(schema);
}

/**
 * Operations whose `ui` layer is a way to WRITE a record through the detail: the New
 * screen, the Edit screen and their mutations.
 */
const DETAIL_WRITE_OPERATIONS: readonly string[] = ['create', 'createBatch', 'update', 'updateById'];

/**
 * Whether the detail is a read-only view of the record: it is emitted (`isDetailComponentEmitted`)
 * and the module excludes EVERY write operation of the `ui` layer. The ONE predicate the detail,
 * form, list, resolvers, barrel, file planner and route writer read, so none of them can
 * disagree about whether a form or a `new` / `edit` route exists. Declared, never inferred: the
 * `excludedOperations` list is the only input.
 */
export function isReadOnlyDetail(
  schema: ExcludedOperationsSource & {
    excludedFiles?: string[];
    front?: { detailMode?: string };
    moduleName: string;
  },
): boolean {
  return (
    isDetailComponentEmitted(schema) &&
    DETAIL_WRITE_OPERATIONS.every((operation) => isOperationExcluded(schema, operation, 'ui'))
  );
}

/**
 * Unified path exclusion check for templates.
 * Evaluates both `excludedFiles` and `excludedOperations` from the schema.
 * Templates call: `it.filters.isAllowPath(it.schema, operation, ...pathSegments)`
 * Pass `''` as operation to check only excludedFiles.
 */
export function isAllowPath(
  schema: ExcludedOperationsSource & {
    boundedContextName: string;
    excludedFiles?: string[];
    moduleName: string;
    moduleNames: string;
  },
  operation: string,
  ...pathSegments: string[]
): boolean {
  return isPathAllowedByExclusions(
    schema.excludedFiles,
    excludedLayersOf(schema),
    schema.boundedContextName,
    schema.moduleName,
    schema.moduleNames,
    operation,
    ...pathSegments,
  );
}

export {
  addI18nPropertySignature,
  getAggregateNameFromPropertyRelationship,
  getBoundedContextNameFromPropertyRelationship,
  getModuleNameFromPropertyRelationship,
  getModuleNamesFromPropertyRelationship,
  getPropertyEnumOptions,
  getPropertyName,
  isAllowProperty,
} from './property-mappers.js';

export {
  hasQuotation as hasQuotationProperty,
  isI18nRelationProperty,
  isPivot as isPivotProperty,
  isPrimaryKey as isPrimaryKeyProperty,
} from './property-predicates.js';
