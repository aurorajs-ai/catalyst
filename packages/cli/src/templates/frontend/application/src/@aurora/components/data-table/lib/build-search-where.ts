import type { WhereClause } from '../../../query-dsl';
import { nestWhereCondition } from './nested-column';

/**
 * Builds an Aurora Query DSL `where` clause for searching across multiple
 * columns using `iLike`. Produces a bare `or` array so any matching column
 * satisfies the filter.
 *
 * Column ids using dot notation (e.g. `'boundedContext.name'`) are translated
 * to the DSL's nested relation object (EXISTS filter) automatically.
 *
 * @param value - The search string
 * @param columns - Column ids to search in
 * @returns A DSL where clause, or undefined if value is empty
 *
 * @example
 * buildSearchWhere('tag', ['name'])
 * // { or: [{ name: { iLike: '%tag%' } }] }
 *
 * buildSearchWhere('iam', ['name', 'boundedContext.name'])
 * // { or: [
 * //   { name: { iLike: '%iam%' } },
 * //   { boundedContext: { name: { iLike: '%iam%' } } },
 * // ] }
 */
export function buildSearchWhere(value: string, columns: string[]): WhereClause | undefined {
  const trimmed = value?.trim();
  if (!trimmed || columns.length === 0) return undefined;

  return {
    or: columns.map((col) => nestWhereCondition(col, { iLike: `%${trimmed}%` })),
  };
}
