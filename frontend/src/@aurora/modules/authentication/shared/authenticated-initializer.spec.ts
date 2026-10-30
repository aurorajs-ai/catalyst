import { ErrorHandler, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import {
  AuthenticatedInitializerRunner,
  provideAuthenticatedInitializer,
} from './authenticated-initializer';
import { TokenStore } from './token-store.service';

describe('AuthenticatedInitializerRunner', () => {
  const authenticated = signal(true);
  const errors: unknown[] = [];

  const setup = (callback: () => void): void => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TokenStore, useValue: { authenticated } },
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
});
