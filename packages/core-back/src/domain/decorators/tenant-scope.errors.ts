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
 */
export class TenantScopeMisconfiguredError extends InternalServerErrorException {
  constructor(params: { decorator: 'TenantConstraint' | 'TenantPolicy'; accountIndex: number }) {
    super({
      statusCode: 500,
      error: 'Internal Server Error',
      message: `${params.decorator} is misconfigured: no principal was supplied at argument index ${params.accountIndex}.`,
      translation: 'Errors.TenantScopeMisconfigured',
      params,
    });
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
