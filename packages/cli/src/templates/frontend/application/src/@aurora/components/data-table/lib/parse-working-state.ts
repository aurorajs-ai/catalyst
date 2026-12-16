import type {
  ColumnCustomField,
  ColumnFilterDeclaration,
  ColumnFilterSpec,
  FilterTree,
  TableSortState,
  TableWorkingState,
} from '../types';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZE_OPTIONS, FILTER_OPERATORS } from '../types';
import { filterOperatorsOf } from './column-helpers';
import { decodeFilterParam } from './filter-tree-codec';

export const MAX_FILTER_NODES = 32;
export const MAX_FILTER_VALUE_LENGTH = 256;
/** Format cap of the filter tree: the root group plus one level of subgroups. */
export const MAX_FILTER_DEPTH = 2;

export type GroupOperator = 'and' | 'or';
export type WorkingStateIssue = 'filter' | 'sort' | 'page' | 'size';

/** The URL form of the working state: every value is the raw string of a query param. */
export interface WorkingStateParams {
  search?: string;
  sort?: string;
  page?: string;
  size?: string;
  filter?: string;
  view?: string;
}

/** The slice of a column definition the parser reads. `DataTableColumnDef` satisfies it. */
export type WorkingStateColumn = ColumnFilterDeclaration & {
  readonly id?: string;
  readonly accessorKey?: unknown;
  readonly sortable?: boolean;
  readonly customField?: ColumnCustomField;
};

export interface FilterableColumnMetadata {
  readonly operators: readonly string[];
  /** Selects the injected value rule: the custom-field type, else the filter type. */
  readonly type?: string;
  /** Source of the built-in value rule; absent for custom-field columns, which get none. */
  readonly filter?: ColumnFilterSpec;
}

export interface WorkingStateMetadata {
  readonly filterable: ReadonlyMap<string, FilterableColumnMetadata>;
  readonly sortable: ReadonlySet<string>;
  readonly pageSizes: readonly number[];
  readonly defaultPageSize: number;
  readonly groupOperators: readonly GroupOperator[];
  readonly maxDepth: number;
  readonly deferredColumnPrefixes: readonly string[];
  /** A non-empty search waits for the late columns too (see `isSearchDeferred`). */
  readonly deferSearch: boolean;
  /**
   * Relation ids known to exist. Undefined: a valid relation leaf is reported as pending
   * (`deferred`) instead of being checked; defined: every relation id must be in it.
   */
  readonly relationIds?: ReadonlySet<string>;
}

export interface WorkingStateMetadataOptions {
  readonly pageSizes?: readonly number[];
  readonly defaultPageSize?: number;
  /** What the table can apply. Defaults to `and` and `or`. */
  readonly groupOperators?: readonly GroupOperator[];
  /** Defaults to 2: the root group plus one level of subgroups. */
  readonly maxDepth?: number;
  /** Unknown columns with one of these prefixes make the filter `deferred` instead of invalid. */
  readonly deferredColumnPrefixes?: readonly string[];
  /**
   * The general search also covers the late columns (custom fields), so a first page fetched
   * before they exist would miss matches: a non-empty search then waits like a deferred filter.
   */
  readonly deferSearch?: boolean;
  /** Allowed operators per column key; a column not listed accepts those of its filter type. */
  readonly operators?: Readonly<Record<string, readonly string[]>>;
  /** Relation ids known to exist (see `WorkingStateMetadata.relationIds`). */
  readonly relationIds?: ReadonlySet<string>;
}

export type ValueRule = (value: string, operator: string) => boolean;
export type ValueRules = Readonly<Partial<Record<string, ValueRule>>>;

export interface WorkingStateParseResult {
  readonly state: TableWorkingState;
  readonly issues: WorkingStateIssue[];
  readonly filter: 'none' | 'valid' | 'invalid' | 'deferred';
  readonly deferredFilterRaw?: string;
  /** Relation ids of a `deferred` filter still to look up, by column id. */
  readonly pendingRelationIds?: ReadonlyMap<string, readonly string[]>;
  /** Reserved param: read and preserved, never applied. */
  readonly view?: string;
}

interface ParsedLeaf {
  c: string;
  o: string;
  v: string | string[];
}

function columnKey(column: WorkingStateColumn): string | undefined {
  if (column.id !== undefined) return column.id;
  return typeof column.accessorKey === 'string' ? column.accessorKey : undefined;
}

export function buildWorkingStateMetadata(
  columns: readonly WorkingStateColumn[],
  options: WorkingStateMetadataOptions,
): WorkingStateMetadata {
  const filterable = new Map<string, FilterableColumnMetadata>();
  const sortable = new Set<string>();

  for (const column of columns) {
    const key = columnKey(column);
    if (key === undefined) continue;
    if (column.sortable === true) sortable.add(key);
    if (column.filterable === true) {
      filterable.set(key, {
        operators: options.operators?.[key] ?? filterOperatorsOf(column),
        type: column.customField?.type ?? column.filter.type,
        ...(column.customField === undefined ? { filter: column.filter } : {}),
      });
    }
  }

  return {
    filterable,
    sortable,
    pageSizes: options.pageSizes ?? DEFAULT_PAGE_SIZE_OPTIONS,
    defaultPageSize: options.defaultPageSize ?? DEFAULT_PAGE_SIZE,
    groupOperators: options.groupOperators ?? ['and', 'or'],
    maxDepth: options.maxDepth ?? 2,
    deferredColumnPrefixes: options.deferredColumnPrefixes ?? [],
    deferSearch: options.deferSearch ?? false,
    ...(options.relationIds === undefined ? {} : { relationIds: options.relationIds }),
  };
}

/** True when the table declared `deferSearch` and the search has text (blank counts as empty). */
export function isSearchDeferred(metadata: WorkingStateMetadata, search: string): boolean {
  return metadata.deferSearch && search.trim() !== '';
}

interface FilterValidationContext {
  readonly metadata: WorkingStateMetadata;
  readonly valueRules: ValueRules;
  nodes: number;
  deferred: boolean;
  /** Relation ids of the valid relation leaves met while `metadata.relationIds` is undefined. */
  readonly pendingRelationIds: Map<string, string[]>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => own.includes(key));
}

function isNonEmptyValue(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_FILTER_VALUE_LENGTH;
}

const SINGLE_VALUE_OPERATORS: readonly string[] = [
  'contains',
  'equals',
  'startsWith',
  'endsWith',
  'greaterThan',
  'lessThan',
];

/**
 * The shape of `v` the operator requires, rebuilt from fresh literals; `null` when it does not
 * fit. `between` is a pair where an empty string is an open bound, never both.
 */
function readValue(operator: string, value: unknown): string | string[] | null {
  if (SINGLE_VALUE_OPERATORS.includes(operator)) {
    return isNonEmptyValue(value) ? value : null;
  }

  if (!Array.isArray(value)) return null;
  const elements: unknown[] = value;

  if (operator === 'between') {
    const [from, to] = elements;
    if (elements.length !== 2) return null;
    const isBound = (bound: unknown): bound is string =>
      typeof bound === 'string' && bound.length <= MAX_FILTER_VALUE_LENGTH;
    if (!isBound(from) || !isBound(to) || (from === '' && to === '')) return null;
    return [from, to];
  }

  // in, notIn, overlap
  if (elements.length === 0 || !elements.every(isNonEmptyValue)) return null;
  return [...elements] as string[];
}

function isCalendarDay(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
// What `au-datetime-picker` writes: `Date#toISOString()`.
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for the canonical 8-4-4-4-12 hex form, in either case. */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function matchesCalendarDay(pattern: RegExp, value: string): boolean {
  const match = pattern.exec(value);
  return match !== null && isCalendarDay(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** The format a non-empty scalar must have, decided by the column's declared filter type. */
function matchesFilterType(filter: ColumnFilterSpec, value: string): boolean {
  switch (filter.type) {
    case 'number':
      return NUMBER_PATTERN.test(value);
    case 'date':
      return matchesCalendarDay(DATE_PATTERN, value);
    case 'dateTime':
      return matchesCalendarDay(DATE_TIME_PATTERN, value) && Number.isFinite(Date.parse(value));
    case 'boolean':
      return value === 'true' || value === 'false';
    case 'enum':
    case 'enumArray':
      return filter.options.includes(value);
    case 'relation':
    case 'id':
      return isUuid(value);
    case 'text':
    case 'textArray':
      return true;
  }
}

function isVocabularyOperator(operator: unknown): operator is string {
  return typeof operator === 'string' && (FILTER_OPERATORS as readonly string[]).includes(operator);
}

function isDeferredColumn(column: string, metadata: WorkingStateMetadata): boolean {
  return metadata.deferredColumnPrefixes.some((prefix) => column.startsWith(prefix));
}

function nonEmptyScalars(value: string | string[]): string[] {
  const scalars = typeof value === 'string' ? [value] : value;
  return scalars.filter((scalar) => scalar !== '');
}

/** Built-in rule first (static columns only), then the injected one, over each non-empty scalar. */
function passesValueRules(
  known: FilterableColumnMetadata,
  operator: string,
  value: string | string[],
  valueRules: ValueRules,
): boolean {
  const injected = known.type === undefined ? undefined : valueRules[known.type];
  return nonEmptyScalars(value).every(
    (scalar) =>
      (known.filter === undefined || matchesFilterType(known.filter, scalar)) &&
      (injected === undefined || injected(scalar, operator)),
  );
}

/**
 * Checks the ids of a relation leaf against `relationIds` when they are known; otherwise records
 * them as pending, which makes the whole filter `deferred` until the caller looks them up.
 */
function acceptRelationIds(
  column: string,
  ids: string[],
  context: FilterValidationContext,
): boolean {
  const known = context.metadata.relationIds;
  if (known !== undefined) return ids.every((id) => known.has(id));

  context.deferred = true;
  const pending = context.pendingRelationIds.get(column) ?? [];
  for (const id of ids) {
    if (!pending.includes(id)) pending.push(id);
  }
  context.pendingRelationIds.set(column, pending);
  return true;
}

function validateLeaf(
  raw: Record<string, unknown>,
  context: FilterValidationContext,
): ParsedLeaf | null {
  const column = raw['c'];
  const operator = raw['o'];
  if (typeof column !== 'string' || !isVocabularyOperator(operator)) return null;

  const value = readValue(operator, raw['v']);
  if (value === null) return null;

  const known = context.metadata.filterable.get(column);
  if (known === undefined) {
    // Not decidable yet: the column may arrive later. The rest of the tree is still validated.
    if (!isDeferredColumn(column, context.metadata)) return null;
    context.deferred = true;
    return { c: column, o: operator, v: value };
  }

  if (!known.operators.includes(operator)) return null;
  if (!passesValueRules(known, operator, value, context.valueRules)) return null;
  if (known.filter?.type === 'relation' && !acceptRelationIds(column, value as string[], context)) {
    return null;
  }

  return { c: column, o: operator, v: value };
}

/** Returns a fresh node, or `null` when any part of the subtree is invalid. */
function validateNode(
  raw: unknown,
  depth: number,
  context: FilterValidationContext,
): FilterTree | ParsedLeaf | null {
  context.nodes += 1;
  if (context.nodes > MAX_FILTER_NODES) return null;
  if (!isPlainObject(raw)) return null;

  if (hasExactKeys(raw, ['c', 'o', 'v'])) {
    return validateLeaf(raw, context);
  }

  let groupKey: GroupOperator;
  if (hasExactKeys(raw, ['and'])) groupKey = 'and';
  else if (hasExactKeys(raw, ['or'])) groupKey = 'or';
  else return null;

  if (depth > MAX_FILTER_DEPTH || depth > context.metadata.maxDepth) return null;
  if (!context.metadata.groupOperators.includes(groupKey)) return null;

  const children = raw[groupKey];
  if (!Array.isArray(children) || children.length === 0) return null;

  const accepted: Array<FilterTree | ParsedLeaf> = [];
  for (const child of children as unknown[]) {
    const node = validateNode(child, depth + 1, context);
    if (node === null) return null;
    accepted.push(node);
  }

  return groupKey === 'and' ? { and: accepted } : { or: accepted };
}

type FilterOutcome =
  | { kind: 'none' }
  | { kind: 'invalid' }
  | { kind: 'deferred'; raw: string; pendingRelationIds: ReadonlyMap<string, readonly string[]> }
  | { kind: 'valid'; tree: FilterTree };

function parseFilter(
  raw: string | undefined,
  metadata: WorkingStateMetadata,
  valueRules: ValueRules,
): FilterOutcome {
  if (raw === undefined) return { kind: 'none' };

  const decoded = decodeFilterParam(raw);
  if (!decoded.ok) return { kind: 'invalid' };

  const context: FilterValidationContext = {
    metadata,
    valueRules,
    nodes: 0,
    deferred: false,
    pendingRelationIds: new Map(),
  };
  const root = validateNode(decoded.json, 1, context);
  // A leaf is not a valid root: the tree always starts with a group.
  if (root === null || 'c' in root) return { kind: 'invalid' };

  if (context.deferred) {
    return { kind: 'deferred', raw, pendingRelationIds: context.pendingRelationIds };
  }
  return { kind: 'valid', tree: root };
}

function parseSort(raw: string, metadata: WorkingStateMetadata): TableSortState | null {
  const desc = raw.startsWith('-');
  const id = desc ? raw.slice(1) : raw;
  return metadata.sortable.has(id) ? { id, desc } : null;
}

function parseNonNegativeInteger(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

/**
 * Validates untrusted URL (or stored-copy) params against the table's allow-list. An invalid
 * `filter` is discarded whole because dropping one branch of an `or` would silently change the
 * result; an invalid scalar is dropped to its default. The accepted tree is rebuilt from fresh
 * literals: nothing from the parsed input reaches the returned state.
 */
export function parseWorkingState(
  params: WorkingStateParams,
  metadata: WorkingStateMetadata,
  valueRules: ValueRules = {},
): WorkingStateParseResult {
  const issues: WorkingStateIssue[] = [];

  let sort: TableSortState | null = null;
  if (params.sort !== undefined) {
    sort = parseSort(params.sort, metadata);
    if (sort === null) issues.push('sort');
  }

  let page = 0;
  if (params.page !== undefined) {
    const parsed = parseNonNegativeInteger(params.page);
    if (parsed === null) issues.push('page');
    else page = parsed;
  }

  let size = metadata.defaultPageSize;
  if (params.size !== undefined) {
    const parsed = parseNonNegativeInteger(params.size);
    if (parsed !== null && metadata.pageSizes.includes(parsed)) size = parsed;
    else issues.push('size');
  }

  const outcome = parseFilter(params.filter, metadata, valueRules);
  if (outcome.kind === 'invalid') issues.push('filter');

  const state: TableWorkingState = {
    search: params.search ?? '',
    sort,
    page,
    size,
    filter: outcome.kind === 'valid' ? outcome.tree : null,
  };

  return {
    state,
    issues,
    filter: outcome.kind,
    ...(outcome.kind === 'deferred' ? { deferredFilterRaw: outcome.raw } : {}),
    ...(outcome.kind === 'deferred' && outcome.pendingRelationIds.size > 0
      ? { pendingRelationIds: outcome.pendingRelationIds }
      : {}),
    ...(params.view !== undefined ? { view: params.view } : {}),
  };
}
