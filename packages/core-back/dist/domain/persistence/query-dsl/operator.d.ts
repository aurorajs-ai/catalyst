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
export declare const WHERE_OPERATOR: {
    readonly I_LIKE: "iLike";
    readonly EQ: "eq";
    readonly NE: "ne";
    readonly GT: "gt";
    readonly GTE: "gte";
    readonly LT: "lt";
    readonly LTE: "lte";
    readonly IN: "in";
    readonly NOT_IN: "notIn";
    readonly BETWEEN: "between";
    readonly IS_NULL: "isNull";
    readonly CONTAINS: "contains";
    readonly OVERLAP: "overlap";
};
export type WhereOperator = (typeof WHERE_OPERATOR)[keyof typeof WHERE_OPERATOR];
/**
 * Logical connectors that combine `where` nodes. Placed inside a `where` tree
 * alongside field/relation keys.
 */
export declare const LOGICAL_OPERATOR: {
    readonly AND: "and";
    readonly OR: "or";
    readonly NOT: "not";
};
export type LogicalOperator = (typeof LOGICAL_OPERATOR)[keyof typeof LOGICAL_OPERATOR];
/**
 * Aggregation functions routed to Drizzle's core select builder (RQB does not
 * support aggregations).
 */
export declare const AGGREGATE_FUNCTION: {
    readonly COUNT: "count";
    readonly SUM: "sum";
    readonly MAX: "max";
    readonly MIN: "min";
    readonly AVG: "avg";
};
export type AggregateFunction = (typeof AGGREGATE_FUNCTION)[keyof typeof AGGREGATE_FUNCTION];
/** Sort directions accepted by the `order` block. */
export declare const ORDER_DIRECTION: {
    readonly ASC: "asc";
    readonly DESC: "desc";
};
export type OrderDirection = (typeof ORDER_DIRECTION)[keyof typeof ORDER_DIRECTION];
//# sourceMappingURL=operator.d.ts.map