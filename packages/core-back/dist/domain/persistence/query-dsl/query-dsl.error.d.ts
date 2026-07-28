/**
 * Thrown by {@link QueryDslValidator} whenever a query violates the
 * default-deny whitelist — an unknown operator, an unknown block key, a
 * malformed shape, or a raw SQL escape hatch attempt. This is a SECURITY
 * BOUNDARY error: no query that triggers it may reach translation or the
 * database.
 */
export declare class QueryDslError extends Error {
    /** Dot-path locating the offending node inside the query statement. */
    readonly path: string;
    constructor(path: string, reason: string);
}
//# sourceMappingURL=query-dsl.error.d.ts.map