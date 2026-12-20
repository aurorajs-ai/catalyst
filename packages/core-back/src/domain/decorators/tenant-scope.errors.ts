import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

const logger = new Logger('TenantScopeMisconfiguredError');

/**
 * Raised when `@TenantConstraint` / `@TenantPolicy` are applied but no principal is found at the
 * declared `accountIndex` — a MISCONFIGURATION of the emitted code, never a caller mistake (design
 * D7). A 500, not a 403/400: the caller did nothing wrong, the endpoint was wired without the
 * account argument tenant scoping depends on.
 *
 * FIX (judgment-day round 2): `error.message` is not a REST-only, log-only surface. `@nestjs/apollo`'s
 * driver builds `new GraphQLError(exception.message)`
 * (`backend/node_modules/@nestjs/apollo/dist/drivers/apollo-base.driver.js`), so whatever this
 * class assigns to `.message` reaches a GraphQL caller directly, on top of whatever `getResponse()`
 * exposes to REST. Unlike its siblings below — which disclose only a PROPERTY NAME, never a tenant
 * id, to a caller who can act on that information (fix the request) — `decorator` and
 * `accountIndex` are internal wiring facts about OUR generated code, not something the caller did
 * or can fix. `.message` therefore stays the same generic text passed to `super()`, on every
 * transport. Nest's base exception filter never logs an `HttpException` on its own, and the only
 * `APP_FILTER` this app registers (`DatabaseExceptionFilter`) catches database errors alone — so
 * the diagnostic detail is logged explicitly here, via Nest's `Logger`, which is the only place it
 * actually reaches the server log.
 */
export class TenantScopeMisconfiguredError extends InternalServerErrorException {
  constructor(params: { decorator: 'TenantConstraint' | 'TenantPolicy'; accountIndex: number }) {
    super({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'A tenant-scoping decorator is misconfigured. See the server log for detail.',
      translation: 'Errors.TenantScopeMisconfigured',
    });
    logger.error(
      `${params.decorator} is misconfigured: no principal was supplied at argument index ${params.accountIndex}.`,
    );
  }
}

/**
 * Raised by `@TenantPolicy` when a write payload's tenant property (or, for a multi-valued
 * column, one of its members) names a tenant outside the caller's tenant scope. Per design D7 the
 * message SHALL NOT name any tenant id the caller does not already possess — only the property
 * name is disclosed, never the offending value.
 */
export class TenantScopeViolationError extends ForbiddenException {
  constructor(params: { property: string }) {
    super({
      statusCode: 403,
      error: 'Forbidden',
      message: `Payload property "${params.property}" targets a tenant outside the caller's tenant scope.`,
      translation: 'Errors.TenantScopeViolation',
      params,
    });
  }
}

/**
 * Raised by `@TenantPolicy` when a write payload omits the tenant property the aggregate
 * declares. A BAD REQUEST, not "no restriction" — design D7 and the capability spec both require
 * this to be an explicit, named rejection rather than a silent unscoped pass-through.
 */
export class TenantScopeMissingPropertyError extends BadRequestException {
  constructor(params: { property: string }) {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: `Payload is missing required tenant property "${params.property}".`,
      translation: 'Errors.TenantScopeMissingProperty',
      params,
    });
  }
}

/**
 * Raised by `@TenantConstraint` when a caller-controlled query input crosses a relation the
 * aggregate did not declare traversable, names an unknown field, or is malformed. The caller can
 * fix it, so it is a 400 that discloses only the offending path in the caller's own input — never
 * a tenant id or a stored value. `statusCode` in the body is what lets a GraphQL `originalError`
 * carry the status.
 */
export class TenantScopeQueryRejectedError extends BadRequestException {
  constructor(params: { path: string }) {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: `Query input "${params.path}" is not allowed on a tenant-scoped operation.`,
      translation: 'Errors.TenantScopeQueryRejected',
      params,
    });
  }
}
