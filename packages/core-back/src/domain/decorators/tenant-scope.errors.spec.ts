import { Logger } from '@nestjs/common';

import {
  TenantScopeMisconfiguredError,
  TenantScopeMissingPropertyError,
  TenantScopeQueryRejectedError,
  TenantScopeViolationError,
} from './tenant-scope.errors.js';

describe('TenantScopeMisconfiguredError', () => {
  // FIX 8 (judgment-day round 1): `decorator`/`accountIndex` are internal wiring facts about the
  // GENERATED code, not something the caller did or can act on — unlike the sibling errors below,
  // which disclose only a property name. They must never reach the client-visible response body.
  it('(FIX 8) getResponse() — the client-visible body — carries NO params, and a generic message', () => {
    const error = new TenantScopeMisconfiguredError({
      accountIndex: 1,
      decorator: 'TenantPolicy',
    });

    const response = error.getResponse() as Record<string, unknown>;

    expect(response).not.toHaveProperty('params');
    expect(response.message).not.toContain('TenantPolicy');
    expect(response.message).not.toContain('1');
    expect(response.statusCode).toBe(500);
    expect(response.translation).toBe('Errors.TenantScopeMisconfigured');
  });

  // FIX (judgment-day round 2): `@nestjs/apollo` builds `new GraphQLError(exception.message)`, so
  // a GraphQL caller reads `.message` directly — NOT `getResponse()`. Unlike round 1's assumption,
  // `.message` is therefore also client-visible and MUST stay generic. This test would FAIL if the
  // decorator name or the argument index reappeared in `.message`.
  it('(FIX round 2) error.message — read directly by the GraphQL driver — stays generic, no wiring detail', () => {
    const error = new TenantScopeMisconfiguredError({
      accountIndex: 2,
      decorator: 'TenantConstraint',
    });

    expect(error.message).not.toContain('TenantConstraint');
    expect(error.message).not.toContain('2');
    expect(error.message).toBe(
      'A tenant-scoping decorator is misconfigured. See the server log for detail.',
    );
  });

  it('(FIX round 2) logs the full diagnostic via Logger.error at construction time', () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    try {
      new TenantScopeMisconfiguredError({ accountIndex: 3, decorator: 'TenantPolicy' });

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('TenantPolicy is misconfigured'),
      );
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('index 3'));
    } finally {
      // A failed expectation above must still restore Logger.prototype.error — otherwise it stays
      // stubbed for every later test in this worker, silently swallowing real log output.
      errorSpy.mockRestore();
    }
  });
});

describe('TenantScopeMisconfiguredError siblings — unaffected by FIX 8', () => {
  it('TenantScopeViolationError still discloses only the property name in the client-visible body', () => {
    const error = new TenantScopeViolationError({ property: 'tenantId' });
    const response = error.getResponse() as Record<string, unknown>;

    expect(response.params).toEqual({ property: 'tenantId' });
    expect(response.statusCode).toBe(403);
  });

  it('TenantScopeMissingPropertyError still discloses only the property name in the client-visible body', () => {
    const error = new TenantScopeMissingPropertyError({ property: 'tenantId' });
    const response = error.getResponse() as Record<string, unknown>;

    expect(response.params).toEqual({ property: 'tenantId' });
    expect(response.statusCode).toBe(400);
  });
});

describe('TenantScopeQueryRejectedError', () => {
  it('is a 400 whose body carries the translation key and the offending path as its ONLY param', () => {
    const error = new TenantScopeQueryRejectedError({ path: 'query.where.legalEntity' });

    expect(error.getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: expect.any(String),
      translation: 'Errors.TenantScopeQueryRejected',
      params: { path: 'query.where.legalEntity' },
    });
  });

  it('the message carries the path and no other caller-derived value', () => {
    const error = new TenantScopeQueryRejectedError({ path: 'constraint.order[0]' });

    expect(error.message).toBe(
      'Query input "constraint.order[0]" is not allowed on a tenant-scoped operation.',
    );
  });
});
