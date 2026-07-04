/**
 * Barrel-shim of the Aurora Query DSL — re-exports the vocabulary + statement
 * types from their canonical upstream home, `@aurorajs.dev/core-front` (F5
 * upstreaming; the local definitions this shim replaces were the F4
 * merge-window stopgap). Builders, composables and hand-written call sites
 * keep importing from `@aurora/query-dsl` (HR-BARRELS-002) — only this shim
 * knows the source package, keeping `@aurora` the frontend's stable port
 * surface (HR-PORTS-001).
 */
export {
  AGGREGATE_FUNCTION,
  LOGICAL_OPERATOR,
  ORDER_DIRECTION,
  WHERE_OPERATOR,
} from '@aurorajs.dev/core-front';
export type {
  AggregateField,
  AggregateFunction,
  AggregationBlock,
  FieldWhere,
  LogicalOperator,
  LogicalWhere,
  OrderClause,
  OrderDirection,
  QueryStatement,
  RelationNode,
  RelationsBlock,
  ScalarValue,
  WhereClause,
  WhereLeaf,
  WhereOperator,
} from '@aurorajs.dev/core-front';
