import { TestBed } from '@angular/core/testing';
import { SessionStore, type BrowserSessionState } from './session-store.service';

const SIGNED_IN: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'operator-1',
  actorAccountId: null,
  identityKey: 'key-1',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

const setup = (): SessionStore => {
  TestBed.configureTestingModule({ providers: [SessionStore] });
  return TestBed.inject(SessionStore);
};

describe('SessionStore', () => {
  // Spec files of one worker share both storages.
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => localStorage.clear());

  it('deletes the credentials that earlier versions stored, and takes no state from them', () => {
    localStorage.setItem('credentials', btoa(JSON.stringify({ accessToken: 'old' })));
    localStorage.setItem('originCredentials', btoa(JSON.stringify({ accessToken: 'older' })));
    localStorage.setItem('theme', 'dark');

    const store = setup();

    expect(localStorage.getItem('credentials')).toBeNull();
    expect(localStorage.getItem('originCredentials')).toBeNull();
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(store.authenticated()).toBe(false);
  });

  it('is not loaded until the backend state is set', () => {
    const store = setup();

    expect(store.isLoaded()).toBe(false);

    store.set(SIGNED_IN);

    expect(store.isLoaded()).toBe(true);
    expect(store.authenticated()).toBe(true);
    expect(store.accountId()).toBe('operator-1');
    expect(store.identityKey()).toBe('key-1');
    expect(store.expiresAt()).toBe('2030-01-01T00:00:00.000Z');
    expect(store.isImpersonating()).toBe(false);
  });

  it('reports an impersonated session when the state has an actor', () => {
    const store = setup();

    store.set({ ...SIGNED_IN, accountId: 'target-1', actorAccountId: 'operator-1' });

    expect(store.isImpersonating()).toBe(true);
    expect(store.actorAccountId()).toBe('operator-1');
  });

  it('keeps the state in memory only', () => {
    const store = setup();

    store.set(SIGNED_IN);

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clear() leaves a loaded, anonymous session', () => {
    const store = setup();
    store.set(SIGNED_IN);

    store.clear();

    expect(store.isLoaded()).toBe(true);
    expect(store.authenticated()).toBe(false);
    expect(store.identityKey()).toBeNull();
    expect(store.accountId()).toBeNull();
  });
});
