import { Operator } from '@aurorajs.dev/core-common';

/**
 * Builds a Sequelize-compatible `where` clause for searching across
 * multiple columns using `iLike`. Produces an `[or]` array so any
 * matching column satisfies the filter.
 *
 * @param value - The search string
 * @param columns - Column names to search in
 * @returns A where object for QueryStatement, or undefined if value is empty
 *
 * @example
 * buildSearchWhere('tag', ['name'])
 * // { '[or]': [{ name: { '[iLike]': '%tag%' } }] }
 */
export function buildSearchWhere(
  value: string,
  columns: string[],
): Record<string, unknown> | undefined {
  const trimmed = value?.trim();
  if (!trimmed || columns.length === 0) return undefined;

  return {
    [Operator.or]: columns.map((col) => ({
      [col]: { [Operator.iLike]: `%${trimmed}%` },
    })),
  };
}
