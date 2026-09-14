import {
  TenantScopeMisconfiguredError,
  TenantScopeMissingPropertyError,
  TenantScopeViolationError,
} from './tenant-scope.errors';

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

  it('(FIX 8) error.message — read by server-side logging, never serialized by getResponse() — still carries the full diagnostic', () => {
    const error = new TenantScopeMisconfiguredError({
      accountIndex: 2,
      decorator: 'TenantConstraint',
    });

    expect(error.message).toContain('TenantConstraint');
    expect(error.message).toContain('2');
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
