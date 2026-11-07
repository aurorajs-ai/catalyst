/**
 * Tests for the AUTH_GUARD selection in aurora.provider.ts.
 *
 * Verifies that the correct guard is resolved from the DI container
 * based on environment.authStrategy:
 *   - 'local'               → authenticationLocalGuard
 *   - 'authorization-code'  → authorizationCodeGuard
 *
 * We test the REAL exported `authGuardForStrategy` function so that inverting
 * the condition in the production code would immediately break these tests.
 * A re-implemented copy of the selection logic would NOT catch that regression.
 */
import '@angular/compiler';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local' as 'local' | 'authorization-code',
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
    oAuth: { applicationCode: 'aurora' },
    production: false,
    debug: false,
  },
}));

import { authenticationLocalGuard, authorizationCodeGuard } from '@aurora';
import { CommandPaletteNavigation } from '@aurora/modules/command-palette';
import { AUTH_STRATEGY } from '../environments/environment.type';
import { SidebarCommandPaletteNavigation } from './domains/admin/layout/sidebar/sidebar-command-palette-navigation';

// Import the REAL exported function from the production provider.
// If this import fails, the function has not been extracted yet.
import { authGuardForStrategy, provideAurora } from './aurora.provider';

describe('authGuardForStrategy — real production function', () => {
  it('returns authenticationLocalGuard for the "local" strategy', () => {
    const guard = authGuardForStrategy(AUTH_STRATEGY.LOCAL);
    // This test FAILS if the condition is inverted in aurora.provider.ts.
    expect(guard).toBe(authenticationLocalGuard);
  });

  it('returns authorizationCodeGuard for the "authorization-code" strategy', () => {
    const guard = authGuardForStrategy(AUTH_STRATEGY.AUTHORIZATION_CODE);
    // This test FAILS if the condition is inverted in aurora.provider.ts.
    expect(guard).toBe(authorizationCodeGuard);
  });

  it('does NOT return authorizationCodeGuard for the "local" strategy', () => {
    const guard = authGuardForStrategy(AUTH_STRATEGY.LOCAL);
    expect(guard).not.toBe(authorizationCodeGuard);
  });

  it('does NOT return authenticationLocalGuard for the "authorization-code" strategy', () => {
    const guard = authGuardForStrategy(AUTH_STRATEGY.AUTHORIZATION_CODE);
    expect(guard).not.toBe(authenticationLocalGuard);
  });
});

describe('provideAurora — command palette navigation port', () => {
  it('binds CommandPaletteNavigation to the sidebar adapter', () => {
    const binding = provideAurora().find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === CommandPaletteNavigation,
    );

    expect(binding).toMatchObject({ useClass: SidebarCommandPaletteNavigation });
  });
});
