"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryDslError = void 0;
/**
 * Thrown by {@link QueryDslValidator} whenever a query violates the
 * default-deny whitelist — an unknown operator, an unknown block key, a
 * malformed shape, or a raw SQL escape hatch attempt. This is a SECURITY
 * BOUNDARY error: no query that triggers it may reach translation or the
 * database.
 */
class QueryDslError extends Error {
    constructor(path, reason) {
        super(`Invalid Aurora Query DSL at "${path}": ${reason}`);
        this.name = 'QueryDslError';
        this.path = path;
    }
}
exports.QueryDslError = QueryDslError;
//# sourceMappingURL=query-dsl.error.js.map