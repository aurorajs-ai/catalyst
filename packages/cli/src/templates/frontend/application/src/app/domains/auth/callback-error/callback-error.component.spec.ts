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
import CallbackErrorComponent from './callback-error.component';

describe('CallbackErrorComponent', () => {
  it.each(['local', 'authorization-code'] as const)(
    'links to the backend login in the %s strategy',
    (strategy) => {
      (environment as { authStrategy: string }).authStrategy = strategy;
      TestBed.configureTestingModule({ providers: [CallbackErrorComponent] });

      expect(TestBed.inject(CallbackErrorComponent).loginUrl).toBe(
        'http://localhost:8080/api/auth/login',
      );
    },
  );
});
