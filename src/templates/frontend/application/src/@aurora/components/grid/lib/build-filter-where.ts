import { Operator } from '@aurorajs.dev/core-common';
import type { ColumnFilter } from '../components/table-filters.component';

const OPERATOR_MAP: Record<string, string> = {
  contains: Operator.iLike,
  equals: Operator.eq,
  startsWith: Operator.iLike,
  endsWith: Operator.iLike,
  greaterThan: Operator.gt,
  lessThan: Operator.lt,
};

function wrapValue(operator: string, value: string): string {
  switch (operator) {
    case 'contains':
      return `%${value}%`;
    case 'startsWith':
      return `${value}%`;
    case 'endsWith':
      return `%${value}`;
    default:
      return value;
  }
}

/**
 * Converts ColumnFilter[] from the TableFiltersComponent into a
 * Sequelize-compatible `where` clause using Aurora operators.
 *
 * Multiple filters on different columns are combined with AND.
 * Multiple filters on the same column are combined with OR.
 *
 * @returns A where object for QueryStatement, or undefined if no filters
 */
export function buildFilterWhere(filters: ColumnFilter[]): Record<string, unknown> | undefined {
  if (!filters.length) return undefined;

  const conditions = filters.map((f) => ({
    [f.column]: { [OPERATOR_MAP[f.operator] ?? Operator.iLike]: wrapValue(f.operator, f.value) },
  }));

  if (conditions.length === 1) return conditions[0];

  return { [Operator.and]: conditions };
}
