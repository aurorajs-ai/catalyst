import type { WhereClause, WhereLeaf } from '../../../query-dsl';
import type { ColumnFilter } from '../types';
import { nestWhereCondition } from './nested-column';

/**
 * Maps a UI filter operator + value to the corresponding Aurora Query DSL
 * leaf comparison. Text operators wrap the value in the right `iLike`
 * wildcards; comparison operators pass the value through. An unknown
 * operator falls back to a bare `iLike` on the raw value (legacy behavior,
 * preserved 1:1).
 */
function toFilterLeaf(operator: string, value: string): WhereLeaf {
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
 * Converts ColumnFilter[] from the TableFilters into an Aurora Query DSL
 * `where` clause with bare operator keys.
 *
 * Multiple filters are combined with a bare `and`; a single filter is
 * returned unwrapped. Filter columns using dot notation
 * (e.g. `'boundedContext.name'`) are translated to the DSL's nested relation
 * object (EXISTS filter) automatically.
 *
 * @returns A DSL where clause, or undefined if no filters
 */
export function buildFilterWhere(filters: ColumnFilter[]): WhereClause | undefined {
  if (!filters.length) return undefined;

  const conditions = filters.map((filter) =>
    nestWhereCondition(filter.column, toFilterLeaf(filter.operator, filter.value)),
  );

  if (conditions.length === 1) return conditions[0];

  return { and: conditions };
}
