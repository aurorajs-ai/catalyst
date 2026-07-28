import { ExecutionContext } from '@nestjs/common';
/**
 * Utility class for API-layer operations shared across
 * REST and GraphQL transports.
 */
export declare class Api {
    /**
     * Extracts the underlying HTTP request object from a NestJS
     * `ExecutionContext`, regardless of whether the request arrived
     * via REST (`http`) or GraphQL (`graphql`).
     *
     * @template T - Expected request type (defaults to `any`).
     * @param context - The NestJS execution context.
     * @returns The request object, or `undefined` for unsupported context types.
     */
    static getRequestFromExecutionContext<T = any>(context: ExecutionContext): T;
}
//# sourceMappingURL=api.d.ts.map