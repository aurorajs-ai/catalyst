/** The one action of the page starts a fresh sign-in at the own backend, in both strategies. */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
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
import SignedOutComponent from './signed-out.component';

describe('SignedOutComponent', () => {
  it.each(['local', 'authorization-code'] as const)(
    'links to the backend login in the %s strategy',
    (strategy) => {
      (environment as { authStrategy: string }).authStrategy = strategy;
      TestBed.configureTestingModule({ providers: [SignedOutComponent] });

      expect(TestBed.inject(SignedOutComponent).loginUrl).toBe(
        'http://localhost:8080/api/auth/login',
      );
    },
  );
});
