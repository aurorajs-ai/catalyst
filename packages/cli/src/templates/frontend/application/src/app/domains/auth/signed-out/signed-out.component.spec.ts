/**
 * Tests for SignedOutComponent.
 *
 * The sign-in action depends on the auth strategy:
 *   - LOCAL               → starts a NEW authorization request (`/o-auth/authorize` with PKCE);
 *                           the satellite BFF route `/auth/login` does not exist in local mode.
 *   - AUTHORIZATION_CODE  → links to the satellite BFF launcher `${api.rest}/auth/login`.
 *
 * We drive the component class directly to decouple from template rendering and Transloco.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { readPendingAuthorizationRequest } from '@aurora';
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

import { environment } from 'environments/environment';
import { AUTH_STRATEGY } from '../../../../environments/environment.type';
import SignedOutComponent from './signed-out.component';

describe('SignedOutComponent', () => {
  let assignedHref: string;

  beforeEach(() => {
    sessionStorage.clear();
    assignedHref = '';
    vi.stubGlobal('location', {
      ...window.location,
      origin: 'http://localhost:4200',
      get href() {
        return assignedHref;
      },
      set href(v: string) {
        assignedHref = v;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  const setup = (strategy: 'local' | 'authorization-code') => {
    (environment as { authStrategy: string }).authStrategy = strategy;
    TestBed.configureTestingModule({ providers: [SignedOutComponent] });
    return TestBed.inject(SignedOutComponent);
  };

  describe('local strategy', () => {
    it('signIn starts a new authorization request instead of navigating to /auth/login', async () => {
      const component = setup(AUTH_STRATEGY.LOCAL);

      expect(component.usesAuthorizationRequest).toBe(true);
      component.signIn();
      // The PKCE challenge is derived asynchronously; wait for the navigation it ends with.
      await vi.waitFor(() => expect(assignedHref).not.toBe(''));

      expect(readPendingAuthorizationRequest()).not.toBeNull();
      const url = new URL(assignedHref);
      expect(url.pathname).toBe('/api/o-auth/authorize');
      expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:4200/auth/callback');
      expect(assignedHref).not.toContain('/auth/login');
    });
  });

  describe('authorization-code strategy', () => {
    it('keeps the link to the satellite BFF launcher and starts no authorization request', () => {
      const component = setup(AUTH_STRATEGY.AUTHORIZATION_CODE);

      expect(component.usesAuthorizationRequest).toBe(false);
      expect(component.hubLoginUrl).toBe('http://localhost:8080/api/auth/login');
      expect(readPendingAuthorizationRequest()).toBeNull();
    });
  });
});
