import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

const logger = new Logger('TenantScopeMisconfiguredError');

/**
 * Raised when `@TenantConstraint` / `@TenantPolicy` are applied but one of the positional indices
 * they declare does not hold what it claims — no principal at `accountIndex`, or an argument at
 * `queryStatementIndex` that is not a query statement. Both are a MISCONFIGURATION of the emitted
 * code, never a caller mistake (design D7). A 500, not a 403/400: the caller did nothing wrong, the
 * endpoint was wired without an argument tenant scoping depends on.
 *
 * The two cases share this class because they share the consequence — scoping cannot be computed,
 * so the read is refused rather than run unscoped. Only the logged diagnostic differs.
 *
 * FIX (judgment-day round 2): `error.message` is not a REST-only, log-only surface. `@nestjs/apollo`'s
 * driver builds `new GraphQLError(exception.message)`
 * (`backend/node_modules/@nestjs/apollo/dist/drivers/apollo-base.driver.js`), so whatever this
 * class assigns to `.message` reaches a GraphQL caller directly, on top of whatever `getResponse()`
 * exposes to REST. Unlike its siblings below — which disclose only a PROPERTY NAME, never a tenant
 * id, to a caller who can act on that information (fix the request) — `decorator` and
 * `accountIndex` are internal wiring facts about OUR generated code, not something the caller did
 * or can fix. `.message` therefore stays the same generic text passed to `super()`, on every
 * transport. Nest's base exception filter never logs an `HttpException` on its own, and this app
 * registers no `APP_FILTER` — so the diagnostic detail is logged explicitly here, via Nest's
 * `Logger`, which is the only place it actually reaches the server log.
 */
export class TenantScopeMisconfiguredError extends InternalServerErrorException {
  constructor(
    params:
      | { decorator: 'TenantConstraint' | 'TenantPolicy'; accountIndex: number }
      | { decorator: 'TenantConstraint' | 'TenantPolicy'; queryStatementIndex: number },
  ) {
    super({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'A tenant-scoping decorator is misconfigured. See the server log for detail.',
      translation: 'Errors.TenantScopeMisconfigured',
    });

    const detail =
      'accountIndex' in params
        ? `no principal was supplied at argument index ${params.accountIndex}.`
        : `argument index ${params.queryStatementIndex} was declared as the query statement but holds something else, so a declared tenant relation would have gone unscoped.`;

    logger.error(`${params.decorator} is misconfigured: ${detail}`);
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
