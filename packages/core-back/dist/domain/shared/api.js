"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Api = void 0;
const graphql_1 = require("@nestjs/graphql");
/**
 * Utility class for API-layer operations shared across
 * REST and GraphQL transports.
 */
class Api {
    /**
     * Extracts the underlying HTTP request object from a NestJS
     * `ExecutionContext`, regardless of whether the request arrived
     * via REST (`http`) or GraphQL (`graphql`).
     *
     * @template T - Expected request type (defaults to `any`).
     * @param context - The NestJS execution context.
     * @returns The request object, or `undefined` for unsupported context types.
     */
    static getRequestFromExecutionContext(context) {
        if (context.getType() === 'graphql') {
            return graphql_1.GqlExecutionContext.create(context).getContext().req;
        }
        else if (context.getType() === 'http') {
            return context.switchToHttp().getRequest();
        }
        return undefined;
    }
}
exports.Api = Api;
//# sourceMappingURL=api.js.map