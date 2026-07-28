import { QueryStatement } from './query-statement';
/** Options of {@link QueryDslValidator.validate}. */
export interface QueryDslValidatorOptions {
    /** Upper bound for `limit` (top level and relation nodes). Default {@link DEFAULT_MAX_LIMIT}. */
    maxLimit?: number;
    /** Maximum nesting depth of `where`/`relations` recursion. Default {@link DEFAULT_MAX_DEPTH}. */
    maxDepth?: number;
}
/**
 * Generous default cap for `limit`: today's frontend list prefetch uses
 * limit 1000, so 10x headroom keeps legitimate callers unaffected while
 * closing the unbounded-pagination hole (limit 1e12 → full table dump).
 */
export declare const DEFAULT_MAX_LIMIT = 10000;
/**
 * Default recursion depth cap for the `where` tree + `relations` nesting.
 * Deep crafted JSON must produce a validation error, never a stack overflow.
 */
export declare const DEFAULT_MAX_DEPTH = 10;
/**
 * Whitelist walker for the Aurora Query DSL — the SECURITY BOUNDARY that
 * closes the injection surface the Sequelize-shaped contract used to open
 * (`attributes: { literal: ... }`, `fn`, `col`). Default-deny: any operator or
 * key not explicitly recognized is rejected before translation or execution.
 *
 * Pure and DB-free: it only walks the tree and checks shape, so it is
 * exhaustively unit-testable.
 */
export declare class QueryDslValidator {
    static validate(statement: unknown, options?: QueryDslValidatorOptions): QueryStatement;
    private static validateLimit;
    private static validateOffset;
    private static assertDepth;
    private static validateWhereClause;
    private static validateWhereLeaf;
    private static validateRelationsBlock;
    private static validateRelationNode;
    /**
     * @param allowRelationPath - Whether a dot-path `field` (relation-column
     * order) is accepted. `true` at the top level (routed to the core-builder
     * fallback); `false` inside a relation node, where no fallback exists.
     */
    private static validateOrder;
    private static validateAggregation;
}
//# sourceMappingURL=query-dsl-validator.d.ts.map