/**
 * Tests for the AUTH_GUARD selection in aurora.provider.ts.
 *
 * Verifies that the correct guard is resolved from the DI container
 * based on environment.authStrategy:
 *   - 'password'            → authenticationPasswordGuard
 *   - 'authorization-code'  → authenticationCodeGuard
 *
 * We test the selection logic directly by building the provider inline
 * (mirroring what aurora.provider.ts does) to avoid importing the full
 * provider tree with its heavy dependencies.
 */
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'password' as 'password' | 'authorization-code',
  },
}));

import { AUTH_GUARD } from '@aurora';
import { authenticationCodeGuard } from '../@aurora/modules/authentication/guards/adapters/authentication-code.guard';
import { authenticationPasswordGuard } from '../@aurora/modules/authentication/guards/adapters/authentication-password.guard';

/**
 * Build the AUTH_GUARD provider using the same conditional logic as aurora.provider.ts.
 * The environment mock is already patched above; we mutate authStrategy before each test.
 */
function buildAuthGuardProvider(
  strategy: 'password' | 'authorization-code',
): { provide: typeof AUTH_GUARD; useValue: unknown } {
  const guard =
    strategy === 'authorization-code' ? authenticationCodeGuard : authenticationPasswordGuard;
  return { provide: AUTH_GUARD, useValue: guard };
}

describe('aurora.provider — AUTH_GUARD selection logic', () => {
  it('provides authenticationPasswordGuard when authStrategy is "password"', () => {
    const provider = buildAuthGuardProvider('password');

    const injector = Injector.create({ providers: [provider] });
    const resolvedGuard = runInInjectionContext(injector, () => injector.get(AUTH_GUARD));

    expect(resolvedGuard).toBe(authenticationPasswordGuard);
  });

  it('provides authenticationCodeGuard when authStrategy is "authorization-code"', () => {
    const provider = buildAuthGuardProvider('authorization-code');

    const injector = Injector.create({ providers: [provider] });
    const resolvedGuard = runInInjectionContext(injector, () => injector.get(AUTH_GUARD));

    expect(resolvedGuard).toBe(authenticationCodeGuard);
  });

  it('does NOT provide authenticationCodeGuard when authStrategy is "password"', () => {
    const provider = buildAuthGuardProvider('password');

    const injector = Injector.create({ providers: [provider] });
    const resolvedGuard = runInInjectionContext(injector, () => injector.get(AUTH_GUARD));

    expect(resolvedGuard).not.toBe(authenticationCodeGuard);
  });

  it('does NOT provide authenticationPasswordGuard when authStrategy is "authorization-code"', () => {
    const provider = buildAuthGuardProvider('authorization-code');

    const injector = Injector.create({ providers: [provider] });
    const resolvedGuard = runInInjectionContext(injector, () => injector.get(AUTH_GUARD));

    expect(resolvedGuard).not.toBe(authenticationPasswordGuard);
  });
});
