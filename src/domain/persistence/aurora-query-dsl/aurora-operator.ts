/**
 * Field-level (leaf) operators of the Aurora Query DSL — the successor of the
 * Sequelize-shaped {@link import('../sql-statement/operator').Operator} enum.
 *
 * Names are intentionally close to today's `Operator` values (an identity-like
 * rename) so the translation seam maps them onto Drizzle RQB v2 operators with
 * minimal ceremony. MySQL-only fossils (e.g. `indexHints`) are NOT carried over.
 */
export const AURORA_WHERE_OPERATOR = {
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

export type AuroraWhereOperator =
  (typeof AURORA_WHERE_OPERATOR)[keyof typeof AURORA_WHERE_OPERATOR];

/**
 * Logical connectors that combine `where` nodes. Placed inside a `where` tree
 * alongside field/relation keys.
 */
export const AURORA_LOGICAL_OPERATOR = {
  AND: 'and',
  OR: 'or',
  NOT: 'not',
} as const;

export type AuroraLogicalOperator =
  (typeof AURORA_LOGICAL_OPERATOR)[keyof typeof AURORA_LOGICAL_OPERATOR];

/**
 * Aggregation functions routed to Drizzle's core select builder (RQB does not
 * support aggregations).
 */
export const AURORA_AGGREGATE_FUNCTION = {
  COUNT: 'count',
  SUM: 'sum',
  MAX: 'max',
  MIN: 'min',
  AVG: 'avg',
} as const;

export type AuroraAggregateFunction =
  (typeof AURORA_AGGREGATE_FUNCTION)[keyof typeof AURORA_AGGREGATE_FUNCTION];

/** Sort directions accepted by the `order` block. */
export const AURORA_ORDER_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type AuroraOrderDirection =
  (typeof AURORA_ORDER_DIRECTION)[keyof typeof AURORA_ORDER_DIRECTION];
