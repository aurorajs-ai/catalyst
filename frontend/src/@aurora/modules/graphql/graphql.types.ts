import type { DocumentNode } from 'graphql';

/**
 * A single structured entry inside `GraphQLOriginalError.message` when it is an
 * array (NestJS `BadRequestException(errorSink)` bodies). Emitted by
 * aurora-core-back's `ArrayTypeHandler` (enforce-required-many-to-many-relationships)
 * for a required-relation minLength violation — carries its own i18n key
 * (`translation`) alongside every OTHER handler's plain string entries.
 */
export interface GraphQLStructuredMessageEntry {
  readonly message: string;
  readonly translation?: string;
  readonly params?: Record<string, unknown>;
}

export interface GraphQLOriginalError {
  readonly statusCode: number;
  /**
   * NestJS standard body field. May be absent for OAuth errors that use `error`
   * as their primary body key (RFC 6749 §5.2 shape). Always present for
   * validation errors and most NestJS HttpExceptions. Array entries may be
   * plain strings OR `GraphQLStructuredMessageEntry` objects (mixed — see
   * `GraphQLStructuredMessageEntry`'s doc comment).
   */
  readonly message?: string | (string | GraphQLStructuredMessageEntry)[] | Record<string, unknown>;
  /**
   * RFC 6749 §5.2 error code (e.g. `invalid_grant`, `invalid_client`).
   * Present on OAuth flow errors; absent on standard NestJS exceptions.
   */
  readonly error?: string;
  readonly translation?: string;
  readonly params?: Record<string, unknown>;
}

export interface GraphQLTranslationError {
  readonly statusCode: number;
  readonly translation?: string;
  readonly message: string;
}

export interface GraphQLErrorHandler {
  handleGraphQLErrors(errors: readonly GraphQLTranslationError[]): void;
  handleNetworkError(error: Error, statusCode?: number): void;
}

export interface GraphQLAuthHandler {
  getAuthorizationHeader(operationName: string | null): Promise<string | null>;
  /**
   * Attempt a transparent session refresh. Resolves `true` when a fresh access
   * token is now in `TokenStore` (the caller may retry the failed operation),
   * `false` when refresh is unavailable or rejected (caller should sign out).
   * Implementations SHOULD coalesce concurrent calls into a single in-flight
   * refresh (single-flight).
   */
  tryRefresh(): Promise<boolean>;
  handleUnauthorized(): void;
  /**
   * Called instead of `tryRefresh`/`handleUnauthorized` when an access-expiry 401 happens during
   * an IMPERSONATED session. The impersonation token has no refresh token, so the transparent
   * refresh path cannot apply to it, and routing to `handleUnauthorized()` would sign the
   * operator out of their own stacked session — not just end the impersonation. Implementations
   * end the impersonation, restore the operator's own session, and inform the operator.
   */
  handleImpersonationExpiry(): void;
}

export interface GraphQLStatements {
  readonly relationsFields?: string;
  readonly queryPagination?: DocumentNode;
  readonly queryObjectRelations?: DocumentNode;
  readonly queryObjects?: DocumentNode;
  readonly queryObject?: DocumentNode;
  readonly mutationCreateObject?: DocumentNode;
  readonly mutationUpdateObject?: DocumentNode;
  readonly mutationDeleteObjectById?: DocumentNode;
}
