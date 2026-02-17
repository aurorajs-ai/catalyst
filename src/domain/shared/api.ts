import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

/**
 * Utility class for API-layer operations shared across
 * REST and GraphQL transports.
 */
export class Api {
  /**
   * Extracts the underlying HTTP request object from a NestJS
   * `ExecutionContext`, regardless of whether the request arrived
   * via REST (`http`) or GraphQL (`graphql`).
   *
   * @template T - Expected request type (defaults to `any`).
   * @param context - The NestJS execution context.
   * @returns The request object, or `undefined` for unsupported context types.
   */
  static getRequestFromExecutionContext<T = any>(context: ExecutionContext): T {
    if (context.getType<string>() === 'graphql') {
      return GqlExecutionContext.create(context).getContext().req;
    } else if (context.getType<string>() === 'http') {
      return context.switchToHttp().getRequest();
    }

    return undefined as T;
  }
}
