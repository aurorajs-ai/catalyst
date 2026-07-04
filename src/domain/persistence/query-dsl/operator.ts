/**
 * Vocabulary of the Aurora Query DSL — the ORM-neutral wire contract the
 * backend consumes as `QueryStatementInput`. Upstreamed in F5 from the
 * consumer frontend's `@aurora/query-dsl` (its comment mandated exactly this
 * move) as the canonical shared home; it replaces the bracketed legacy
 * `Operator` enum (`'[iLike]'`, `'[or]'`, …) deleted in the same phase.
 *
 * Mirrors the server-side source of truth
 * (`aurora-core-back/src/domain/persistence/query-dsl/operator.ts`).
 */

/** Field-level (leaf) comparison operators — bare keys, e.g. `{ iLike: '%x%' }`. */
export const WHERE_OPERATOR = {
  I_LIKE: 'iLike',
  EQ: 'eq',
  NE: 'ne',
  GT: 'gt',
  GTE: 'gte',
  LT: 'lt',
  LTE: 'lte',
  IN: 'in',
  NOT_IN: 'notIn',
  BETWEEN: 'between',
  IS_NULL: 'isNull',
  CONTAINS: 'contains',
  OVERLAP: 'overlap',
} as const;

export type WhereOperator =
  (typeof WHERE_OPERATOR)[keyof typeof WHERE_OPERATOR];

/** Logical connectors combining `where` nodes, e.g. `{ and: [...] }`. */
export const LOGICAL_OPERATOR = {
  AND: 'and',
  OR: 'or',
  NOT: 'not',
} as const;

export type LogicalOperator =
  (typeof LOGICAL_OPERATOR)[keyof typeof LOGICAL_OPERATOR];

/** Aggregation functions accepted by the statement's `aggregation` block. */
export const AGGREGATE_FUNCTION = {
  COUNT: 'count',
  SUM: 'sum',
  MAX: 'max',
  MIN: 'min',
  AVG: 'avg',
} as const;

export type AggregateFunction =
  (typeof AGGREGATE_FUNCTION)[keyof typeof AGGREGATE_FUNCTION];

/** Sort directions accepted by the `order` block — lowercase, unlike Sequelize's `'ASC'`/`'DESC'`. */
export const ORDER_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type OrderDirection =
  (typeof ORDER_DIRECTION)[keyof typeof ORDER_DIRECTION];
