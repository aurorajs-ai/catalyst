/**
 * Field-level (leaf) operators of the Aurora Query DSL — the successor of the
 * Sequelize-shaped `Operator` enum (`sql-statement/operator.ts`, deleted in
 * F5 — the ~34-value enum this vocabulary replaced no longer exists in the
 * tree).
 *
 * Names are intentionally close to that legacy `Operator`'s values (an
 * identity-like rename) so the translation seam maps them onto Drizzle RQB v2
 * operators with minimal ceremony. MySQL-only fossils (e.g. `indexHints`) were
 * NOT carried over.
 */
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

/**
 * Logical connectors that combine `where` nodes. Placed inside a `where` tree
 * alongside field/relation keys.
 */
export const LOGICAL_OPERATOR = {
  AND: 'and',
  OR: 'or',
  NOT: 'not',
} as const;

export type LogicalOperator =
  (typeof LOGICAL_OPERATOR)[keyof typeof LOGICAL_OPERATOR];

/**
 * Aggregation functions routed to Drizzle's core select builder (RQB does not
 * support aggregations).
 */
export const AGGREGATE_FUNCTION = {
  COUNT: 'count',
  SUM: 'sum',
  MAX: 'max',
  MIN: 'min',
  AVG: 'avg',
} as const;

export type AggregateFunction =
  (typeof AGGREGATE_FUNCTION)[keyof typeof AGGREGATE_FUNCTION];

/** Sort directions accepted by the `order` block. */
export const ORDER_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type OrderDirection =
  (typeof ORDER_DIRECTION)[keyof typeof ORDER_DIRECTION];
