import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { authenticatedGuard, signedOutGuard } from './authentication.guard';
import { AuthenticationService } from './authentication.service';
import { FIRST_RUN_CLEANUP } from './authentication.tokens';
import { SessionStorage } from './ports/session-storage';
import { SessionStore } from './session-store';
import { CONFIG, ScriptedAuthBrowser } from './testing/authentication-harness';
import { InMemorySessionStorage } from './testing/in-memory-session-storage';

describe('authenticatedGuard', () => {
  function setup(stored: string | null) {
    const storage = new InMemorySessionStorage();
    if (stored) storage.entries.set('session', stored);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
      ],
    });
    return TestBed.inject(SessionStore).hydrate();
  }

  const run = () =>
    TestBed.runInInjectionContext(() => authenticatedGuard({} as never, {} as never));

  it('lets a signed-in user through', async () => {
    await setup(JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
    expect(run()).toBe(true);
  });

  it('sends a visitor to the sign-in entry point', async () => {
    await setup(null);
    const result = run();

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/auth/sign-in');
  });
});

describe('signedOutGuard', () => {
  it('clears the pending logout and sends the user to the sign-in entry point', async () => {
    const storage = new InMemorySessionStorage();
    storage.entries.set('logout-pending', '1');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
        {
          provide: AuthenticationService,
          useFactory: () =>
            new AuthenticationService({
              config: CONFIG,
              session: inject(SessionStore),
              storage,
              browser: new ScriptedAuthBrowser(() => ({ kind: 'cancelled' })),
              fetch,
              goToSignIn: () => undefined,
            }),
        },
      ],
    });

    const result = await TestBed.runInInjectionContext(() =>
      signedOutGuard({} as never, {} as never),
    );

    expect(storage.entries.has('logout-pending')).toBe(false);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/auth/sign-in');
  });
});
