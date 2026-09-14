import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

/**
 * Raised when `@TenantConstraint` / `@TenantPolicy` are applied but no principal is found at the
 * declared `accountIndex` — a MISCONFIGURATION of the emitted code, never a caller mistake (design
 * D7). A 500, not a 403/400: the caller did nothing wrong, the endpoint was wired without the
 * account argument tenant scoping depends on.
 *
 * FIX 8 (judgment-day round 1): unlike its siblings below — which disclose only a PROPERTY NAME,
 * never a tenant id, to a caller who can act on that information (fix the request) — `decorator`
 * and `accountIndex` are internal wiring facts about OUR generated code, not something the caller
 * did or can fix. They stay out of the client-visible response body; `this.message` (read by
 * NestJS's own exception logging, NOT by `getResponse()`) still carries the full detail for
 * whoever reads the server log.
 */
export class TenantScopeMisconfiguredError extends InternalServerErrorException {
  constructor(params: { decorator: 'TenantConstraint' | 'TenantPolicy'; accountIndex: number }) {
    super({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'A tenant-scoping decorator is misconfigured. See the server log for detail.',
      translation: 'Errors.TenantScopeMisconfigured',
    });
    // Overrides ONLY the Error's own `.message` (used by loggers/stack traces) — `getResponse()`
    // still returns the generic object passed to `super()` above, verbatim, to the client.
    this.message = `${params.decorator} is misconfigured: no principal was supplied at argument index ${params.accountIndex}.`;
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
