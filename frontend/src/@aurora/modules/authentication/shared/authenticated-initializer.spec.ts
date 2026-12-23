import { ErrorHandler, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import {
  AuthenticatedInitializerRunner,
  provideAuthenticatedInitializer,
} from './authenticated-initializer';
import { SessionStore } from './session-store.service';

describe('AuthenticatedInitializerRunner', () => {
  const authenticated = signal(true);
  const errors: unknown[] = [];

  const setup = (callback: () => void): void => {
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStore, useValue: { authenticated } },
        {
          provide: ErrorHandler,
          useValue: { handleError: (error: unknown) => errors.push(error) },
        },
        provideAuthenticatedInitializer(callback),
      ],
    });
    TestBed.inject(AuthenticatedInitializerRunner);
    TestBed.tick();
  };

  beforeEach(() => {
    authenticated.set(true);
    errors.length = 0;
  });

  it('lets a callback create its own effect through toObservable', () => {
    let subscribed = false;
    setup(() => {
      toObservable(signal(1)).subscribe();
      subscribed = true;
    });

    expect(errors).toEqual([]);
    expect(subscribed).toBe(true);
  });

  it('runs again only for a new sign-in, not when the identity of the session changes', () => {
    const store = new SessionStore();
    const session = {
      isAuthenticated: true,
      accountId: 'operator-1',
      actorAccountId: null,
      identityKey: 'key-operator',
      expiresAt: '2030-01-01T00:00:00.000Z',
    };
    const callback = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionStore, useValue: store },
        provideAuthenticatedInitializer(callback),
      ],
    });
    TestBed.inject(AuthenticatedInitializerRunner);
    TestBed.tick();
    expect(callback).not.toHaveBeenCalled();

    store.set(session);
    TestBed.tick();
    store.set({
      ...session,
      accountId: 'target-1',
      actorAccountId: 'operator-1',
      identityKey: 'key-target',
    });
    TestBed.tick();
    expect(callback).toHaveBeenCalledOnce();

    store.clear();
    TestBed.tick();
    store.set(session);
    TestBed.tick();
    expect(callback).toHaveBeenCalledTimes(2);
  });
});
