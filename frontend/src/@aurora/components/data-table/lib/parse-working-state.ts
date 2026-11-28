import type { ColumnCustomField, FilterTree, TableSortState, TableWorkingState } from '../types';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZE_OPTIONS, FILTER_OPERATORS } from '../types';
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
export interface WorkingStateColumn {
  readonly id?: string;
  readonly accessorKey?: unknown;
  readonly sortable?: boolean;
  readonly filterable?: boolean;
  readonly customField?: ColumnCustomField;
}

export interface FilterableColumnMetadata {
  readonly operators: readonly string[];
  /** Column type that selects the injected value rule; absent for static columns. */
  readonly type?: string;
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
}

export interface WorkingStateMetadataOptions {
  readonly pageSizes?: readonly number[];
  readonly defaultPageSize?: number;
  /** What the table can apply. Defaults to the flat `and` that today's filter UI produces. */
  readonly groupOperators?: readonly GroupOperator[];
  readonly maxDepth?: number;
  /** Unknown columns with one of these prefixes make the filter `deferred` instead of invalid. */
  readonly deferredColumnPrefixes?: readonly string[];
  /**
   * The general search also covers the late columns (custom fields), so a first page fetched
   * before they exist would miss matches: a non-empty search then waits like a deferred filter.
   */
  readonly deferSearch?: boolean;
  /** Allowed operators per column key; a column not listed accepts every `FILTER_OPERATORS` entry. */
  readonly operators?: Readonly<Record<string, readonly string[]>>;
}

export type ValueRule = (value: string, operator: string) => boolean;
export type ValueRules = Readonly<Partial<Record<string, ValueRule>>>;

export interface WorkingStateParseResult {
  readonly state: TableWorkingState;
  readonly issues: WorkingStateIssue[];
  readonly filter: 'none' | 'valid' | 'invalid' | 'deferred';
  readonly deferredFilterRaw?: string;
  /** Reserved param: read and preserved, never applied. */
  readonly view?: string;
}

interface ParsedLeaf {
  c: string;
  o: string;
  v: string;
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
        operators: options.operators?.[key] ?? FILTER_OPERATORS,
        type: column.customField?.type,
      });
    }
  }

  return {
    filterable,
    sortable,
    pageSizes: options.pageSizes ?? DEFAULT_PAGE_SIZE_OPTIONS,
    defaultPageSize: options.defaultPageSize ?? DEFAULT_PAGE_SIZE,
    groupOperators: options.groupOperators ?? ['and'],
    maxDepth: options.maxDepth ?? 1,
    deferredColumnPrefixes: options.deferredColumnPrefixes ?? [],
    deferSearch: options.deferSearch ?? false,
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
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => own.includes(key));
}

function isValidValue(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_FILTER_VALUE_LENGTH;
}

function isVocabularyOperator(operator: unknown): operator is string {
  return typeof operator === 'string' && (FILTER_OPERATORS as readonly string[]).includes(operator);
}

function isDeferredColumn(column: string, metadata: WorkingStateMetadata): boolean {
  return metadata.deferredColumnPrefixes.some((prefix) => column.startsWith(prefix));
}

function validateLeaf(
  raw: Record<string, unknown>,
  context: FilterValidationContext,
): ParsedLeaf | null {
  const column = raw['c'];
  const operator = raw['o'];
  const value = raw['v'];
  if (typeof column !== 'string' || !isVocabularyOperator(operator) || !isValidValue(value)) {
    return null;
  }

  const known = context.metadata.filterable.get(column);
  if (known === undefined) {
    // Not decidable yet: the column may arrive later. The rest of the tree is still validated.
    if (!isDeferredColumn(column, context.metadata)) return null;
    context.deferred = true;
    return { c: column, o: operator, v: value };
  }

  if (!known.operators.includes(operator)) return null;
  if (known.type !== undefined) {
    const rule = context.valueRules[known.type];
    if (rule !== undefined && !rule(value, operator)) return null;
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
  | { kind: 'deferred'; raw: string }
  | { kind: 'valid'; tree: FilterTree };

function parseFilter(
  raw: string | undefined,
  metadata: WorkingStateMetadata,
  valueRules: ValueRules,
): FilterOutcome {
  if (raw === undefined) return { kind: 'none' };

  const decoded = decodeFilterParam(raw);
  if (!decoded.ok) return { kind: 'invalid' };

  const context: FilterValidationContext = { metadata, valueRules, nodes: 0, deferred: false };
  const root = validateNode(decoded.json, 1, context);
  // A leaf is not a valid root: the tree always starts with a group.
  if (root === null || 'c' in root) return { kind: 'invalid' };

  if (context.deferred) return { kind: 'deferred', raw };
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
    ...(params.view !== undefined ? { view: params.view } : {}),
  };
}
