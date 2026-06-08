/**
 * Tests for SignOutComponent.
 *
 * The component must navigate differently depending on the configured auth strategy:
 *   - AUTH_STRATEGY.PASSWORD            → navigate to '/auth/sign-in' (local form).
 *   - AUTH_STRATEGY.AUTHORIZATION_CODE  → navigate to '/signed-out' (static terminal page,
 *                                         NOT a hub window.location.href bounce).
 *
 * We test the exported `signOutDestinationForStrategy` pure function so that
 * inverting the condition in the production code immediately breaks these tests.
 *
 * TDD: these tests were written BEFORE the strategy-aware logic was added.
 */
import '@angular/compiler';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'password' as 'password' | 'authorization-code',
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
    oAuth: { applicationCode: 'aurora', applicationSecret: 'secret' },
    production: false,
    debug: false,
  },
}));

import { environment } from 'environments/environment';
import { AUTH_STRATEGY } from '../../../../environments/environment.type';
import { signOutDestinationForStrategy } from './sign-out.component';

describe('signOutDestinationForStrategy — password strategy', () => {
  beforeEach(() => {
    (environment as { authStrategy: string }).authStrategy = AUTH_STRATEGY.PASSWORD;
  });

  it('returns /auth/sign-in so the user lands on the local login form', () => {
    const destination = signOutDestinationForStrategy(AUTH_STRATEGY.PASSWORD);
    // This test FAILS if the condition is inverted in sign-out.component.ts.
    expect(destination).toBe('/auth/sign-in');
  });

  it('does NOT return /signed-out for password strategy', () => {
    const destination = signOutDestinationForStrategy(AUTH_STRATEGY.PASSWORD);
    expect(destination).not.toBe('/signed-out');
  });
});

describe('signOutDestinationForStrategy — authorization-code strategy', () => {
  beforeEach(() => {
    (environment as { authStrategy: string }).authStrategy = AUTH_STRATEGY.AUTHORIZATION_CODE;
  });

  it('returns /signed-out so the user does NOT hit noLocalAuthGuard (avoids hub re-auth loop)', () => {
    const destination = signOutDestinationForStrategy(AUTH_STRATEGY.AUTHORIZATION_CODE);
    // This test FAILS if the condition is inverted in sign-out.component.ts.
    expect(destination).toBe('/signed-out');
  });

  it('does NOT return /auth/sign-in in authorization-code mode (would trigger noLocalAuthGuard re-auth)', () => {
    const destination = signOutDestinationForStrategy(AUTH_STRATEGY.AUTHORIZATION_CODE);
    expect(destination).not.toBe('/auth/sign-in');
  });

  it('does NOT use window.location.href (no hub bounce — satellite session only, RP-initiated logout is deferred)', () => {
    // window.location.href must NOT be set by the destination selector — the hub session is
    // intentionally NOT terminated here (RP-initiated logout is a deferred follow-up).
    let hrefWasSet = false;
    vi.stubGlobal('location', {
      ...window.location,
      set href(_v: string) {
        hrefWasSet = true;
      },
    });

    signOutDestinationForStrategy(AUTH_STRATEGY.AUTHORIZATION_CODE);

    expect(hrefWasSet).toBe(false);
    vi.unstubAllGlobals();
  });
});
