import type { ValueOf } from '../types';

/**
 * Frontend-local vocabulary of the Aurora Query DSL — the ORM-neutral wire
 * contract the F3 backend consumes as `QueryStatementInput`.
 *
 * This mirrors the server-side source of truth
 * (`aurora-core-back/src/domain/persistence/query-dsl/operator.ts`)
 * and replaces the bracketed `Operator` enum from `@aurorajs.dev/core-front`
 * (`'[iLike]'`, `'[or]'`, …) for query building. Living here keeps the merge
 * window self-contained (design D1): no external npm release is needed, and
 * `@aurora` remains the frontend's stable port surface (HR-PORTS-001). F5 may
 * upstream this vocabulary to `@aurorajs.dev/core-front` as a shared type.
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

export type WhereOperator = ValueOf<typeof WHERE_OPERATOR>;

/** Logical connectors combining `where` nodes, e.g. `{ and: [...] }`. */
export const LOGICAL_OPERATOR = {
  AND: 'and',
  OR: 'or',
  NOT: 'not',
} as const;

export type LogicalOperator = ValueOf<typeof LOGICAL_OPERATOR>;

/** Aggregation functions accepted by the statement's `aggregation` block. */
export const AGGREGATE_FUNCTION = {
  COUNT: 'count',
  SUM: 'sum',
  MAX: 'max',
  MIN: 'min',
  AVG: 'avg',
} as const;

export type AggregateFunction = ValueOf<typeof AGGREGATE_FUNCTION>;

/** Sort directions accepted by the `order` block — lowercase, unlike Sequelize's `'ASC'`/`'DESC'`. */
export const ORDER_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type OrderDirection = ValueOf<typeof ORDER_DIRECTION>;
