"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORDER_DIRECTION = exports.AGGREGATE_FUNCTION = exports.LOGICAL_OPERATOR = exports.WHERE_OPERATOR = void 0;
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
exports.WHERE_OPERATOR = {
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
};
/**
 * Logical connectors that combine `where` nodes. Placed inside a `where` tree
 * alongside field/relation keys.
 */
exports.LOGICAL_OPERATOR = {
    AND: 'and',
    OR: 'or',
    NOT: 'not',
};
/**
 * Aggregation functions routed to Drizzle's core select builder (RQB does not
 * support aggregations).
 */
exports.AGGREGATE_FUNCTION = {
    COUNT: 'count',
    SUM: 'sum',
    MAX: 'max',
    MIN: 'min',
    AVG: 'avg',
};
/** Sort directions accepted by the `order` block. */
exports.ORDER_DIRECTION = {
    ASC: 'asc',
    DESC: 'desc',
};
//# sourceMappingURL=operator.js.map