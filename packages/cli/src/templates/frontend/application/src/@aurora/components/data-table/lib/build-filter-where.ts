import type { RowData } from '@tanstack/angular-table';
import type { FieldWhere, WhereClause, WhereLeaf } from '../../../query-dsl';
import type {
  ColumnFilter,
  DataTableColumnDef,
  FilterLeaf,
  FilterNode,
  FilterTree,
} from '../types';
import { nestCustomFieldWhere, type CustomFieldFilter } from './custom-field-column';
import { nestWhereCondition } from './nested-column';
import { isUuid } from './parse-working-state';

/**
 * Maps a UI filter operator + value to the corresponding Aurora Query DSL
 * leaf comparison. Text operators wrap the value in the right `iLike`
 * wildcards; comparison operators pass the value through. An unknown
 * operator falls back to a bare `iLike` on the raw value (legacy behavior,
 * preserved 1:1 for custom-field columns).
 */
export function toFilterLeaf(operator: string, value: string): WhereLeaf {
  switch (operator) {
    case 'contains':
      return { iLike: `%${value}%` };
    case 'startsWith':
      return { iLike: `${value}%` };
    case 'endsWith':
      return { iLike: `%${value}` };
    case 'equals':
      return { eq: value };
    case 'greaterThan':
      return { gt: value };
    case 'lessThan':
      return { lt: value };
    default:
      return { iLike: value };
  }
}

/**
 * Compiles the filter tree into an Aurora Query DSL `where` clause with bare operator keys.
 *
 * Groups become a bare `and`/`or`; a group with one child is unwrapped and a group with none
 * disappears, so the backend never receives an empty `and`/`or`. Each leaf is compiled by the
 * filter type its column declares. A custom-field column keeps its pre-typed path: the leaf goes
 * through `resolveFilter`, which may return a `CustomFieldFilter` or drop the leaf (`undefined`).
 *
 * A leaf that names an unknown or non-filterable column, an operator its filter type does not
 * have or a value of the wrong shape throws: only the parser and the builder produce leaves, so
 * reaching it is a wiring bug, not user input.
 *
 * @returns A DSL where clause, or undefined when the tree yields no condition
 */
export function buildFilterWhere<T extends RowData>(
  tree: FilterTree | null,
  columns: readonly DataTableColumnDef<T>[],
  resolveFilter?: (filter: ColumnFilter) => ColumnFilter | CustomFieldFilter | undefined,
): WhereClause | undefined {
  if (tree === null) return undefined;
  return compileNode(tree, columns, resolveFilter);
}

type ResolveFilter = (filter: ColumnFilter) => ColumnFilter | CustomFieldFilter | undefined;

function isLeaf(node: FilterNode): node is FilterLeaf {
  return 'c' in node;
}

function compileNode<T extends RowData>(
  node: FilterNode,
  columns: readonly DataTableColumnDef<T>[],
  resolveFilter: ResolveFilter | undefined,
): WhereClause | undefined {
  if (isLeaf(node)) return compileLeaf(node, columns, resolveFilter);

  const operator = 'and' in node ? 'and' : 'or';
  const children = ('and' in node ? node.and : node.or)
    .map((child) => compileNode(child, columns, resolveFilter))
    .filter((condition): condition is WhereClause => condition !== undefined);

  if (children.length === 0) return undefined;
  if (children.length === 1) return children[0];
  return { [operator]: children } as WhereClause;
}

function compileLeaf<T extends RowData>(
  leaf: FilterLeaf,
  columns: readonly DataTableColumnDef<T>[],
  resolveFilter: ResolveFilter | undefined,
): FieldWhere | undefined {
  const column = columns.find((candidate) => candidate.id === leaf.c);
  if (column === undefined) throw new Error(`Filter on unknown column "${leaf.c}".`);

  if (column.customField !== undefined) return compileCustomFieldLeaf(leaf, resolveFilter);

  const spec = column.filter;
  if (spec === undefined) throw new Error(`Filter on non-filterable column "${leaf.c}".`);

  switch (spec.type) {
    case 'text':
      return compileText(leaf);
    case 'number':
      return compileNumber(leaf);
    case 'date':
    case 'dateTime':
      return compileRange(leaf, (bound) => bound);
    case 'boolean':
      expectOperator(leaf, ['equals']);
      return nestWhereCondition(leaf.c, { eq: scalar(leaf) === 'true' });
    case 'id':
      return compileId(leaf);
    case 'enum':
      expectOperator(leaf, ['in', 'notIn']);
      return nestWhereCondition(leaf.c, listLeaf(leaf));
    case 'enumArray':
      expectOperator(leaf, ['overlap']);
      return nestWhereCondition(leaf.c, { overlap: list(leaf) });
    case 'textArray':
      expectOperator(leaf, ['contains']);
      return nestWhereCondition(leaf.c, { contains: [scalar(leaf)] });
    case 'relation':
      // Filters by the foreign key itself, never by the display field, so it is never nested.
      expectOperator(leaf, ['in', 'notIn']);
      return { [spec.field]: listLeaf(leaf) };
  }
}

function compileCustomFieldLeaf(
  leaf: FilterLeaf,
  resolveFilter: ResolveFilter | undefined,
): FieldWhere | undefined {
  const filter: ColumnFilter = {
    column: leaf.c,
    columnLabel: leaf.c,
    operator: leaf.o,
    value: scalar(leaf),
  };
  const resolved = resolveFilter === undefined ? filter : resolveFilter(filter);
  if (resolved === undefined) return undefined;

  if ('kind' in resolved) {
    return nestCustomFieldWhere(resolved.definitionId, resolved.valueColumn, resolved.condition);
  }
  return nestWhereCondition(resolved.column, toFilterLeaf(resolved.operator, resolved.value));
}

function compileText(leaf: FilterLeaf): FieldWhere {
  expectOperator(leaf, ['contains', 'equals', 'startsWith', 'endsWith']);
  return nestWhereCondition(leaf.c, toFilterLeaf(leaf.o, scalar(leaf)));
}

/** A value that is not a uuid is not sent: the column is `uuid` and the database rejects anything else. */
function compileId(leaf: FilterLeaf): FieldWhere | undefined {
  expectOperator(leaf, ['equals']);
  const value = scalar(leaf);
  return isUuid(value) ? nestWhereCondition(leaf.c, { eq: value }) : undefined;
}

function compileNumber(leaf: FilterLeaf): FieldWhere {
  expectOperator(leaf, ['equals', 'between']);
  if (leaf.o === 'equals') return nestWhereCondition(leaf.c, { eq: Number(scalar(leaf)) });
  return compileRange(leaf, Number);
}

/** `between` is inclusive on both ends; an empty bound is left out. */
function compileRange(leaf: FilterLeaf, convert: (bound: string) => string | number): FieldWhere {
  expectOperator(leaf, ['between']);
  const [from, to] = list(leaf);
  const range: Record<string, string | number> = {};
  if (from !== '') range['gte'] = convert(from);
  if (to !== '') range['lte'] = convert(to);
  return nestWhereCondition(leaf.c, range);
}

function listLeaf(leaf: FilterLeaf): WhereLeaf {
  return leaf.o === 'in' ? { in: list(leaf) } : { notIn: list(leaf) };
}

function expectOperator(leaf: FilterLeaf, allowed: readonly string[]): void {
  if (!allowed.includes(leaf.o)) {
    throw new Error(`Operator "${leaf.o}" is not valid for column "${leaf.c}".`);
  }
}

function scalar(leaf: FilterLeaf): string {
  if (typeof leaf.v !== 'string') {
    throw new Error(`Operator "${leaf.o}" on column "${leaf.c}" needs a single value.`);
  }
  return leaf.v;
}

function list(leaf: FilterLeaf): string[] {
  if (typeof leaf.v === 'string') {
    throw new Error(`Operator "${leaf.o}" on column "${leaf.c}" needs a list of values.`);
  }
  return [...leaf.v];
}
