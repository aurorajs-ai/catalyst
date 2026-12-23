/**
 * `SessionRecoveryCoordinatorService`: the single owner of what the user sees when an operation
 * fails for a session reason. It never sends an operation again and issues no grant.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { BrowserSessionApi } from './browser-session.api';
import { LandingResolverService } from './landing-resolver.service';
import {
  IMPERSONATION_ENDED_TOAST_ID,
  sessionFailureOf,
  SessionRecoveryCoordinatorService,
} from './session-recovery-coordinator.service';
import { SessionStore, type BrowserSessionState } from './session-store.service';

const OPERATOR: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'operator-1',
  actorAccountId: null,
  identityKey: 'key-operator',
  expiresAt: '2030-01-01T00:00:00.000Z',
};
const IMPERSONATED: BrowserSessionState = {
  ...OPERATOR,
  accountId: 'target-1',
  actorAccountId: 'operator-1',
  identityKey: 'key-target',
};
const ANONYMOUS: BrowserSessionState = {
  isAuthenticated: false,
  accountId: null,
  actorAccountId: null,
  identityKey: null,
  expiresAt: null,
};

let assignedHref: string;
let toastInfo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  sessionStorage.clear();
  assignedHref = '';
  vi.stubGlobal('location', {
    get href() {
      return assignedHref;
    },
    set href(value: string) {
      assignedHref = value;
    },
  });
  toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
});

afterEach(() => {
  toastInfo.mockRestore();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function setup(initial: BrowserSessionState, url = '/iam/accounts') {
  const answers = new Subject<BrowserSessionState>();
  const state = vi.fn(() => answers.asObservable());
  const apply = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      SessionStore,
      SessionRecoveryCoordinatorService,
      { provide: BrowserSessionApi, useValue: { state } },
      { provide: LandingResolverService, useValue: { apply } },
      { provide: Router, useValue: { url } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
    ],
  });
  const store = TestBed.inject(SessionStore);
  store.set(initial);

  const answer = (next: BrowserSessionState): void => {
    answers.next(next);
    answers.complete();
  };
  return {
    store,
    state,
    apply,
    answer,
    answers,
    coordinator: TestBed.inject(SessionRecoveryCoordinatorService),
  };
}

const notices = (): unknown[] => toastInfo.mock.calls.map((call: unknown[]) => call[0]);

describe('sessionFailureOf', () => {
  it('classifies by status and error code', () => {
    expect(sessionFailureOf(401, 'invalid_token')).toBe('ended');
    expect(sessionFailureOf(409, 'session_identity_changed')).toBe('identity-changed');
    expect(sessionFailureOf(503, 'session_unavailable')).toBe('unavailable');
  });

  it('leaves any other error, a permission 403 included, to its normal handling', () => {
    expect(sessionFailureOf(403, 'Forbidden')).toBeNull();
    expect(sessionFailureOf(409, 'Conflict')).toBeNull();
    expect(sessionFailureOf(401, 'invalid_client')).toBeNull();
    expect(sessionFailureOf(503, 'browser_session_disabled')).toBeNull();
  });
});

describe('SessionRecoveryCoordinatorService — session ended', () => {
  it('clears the state, gives one notice and starts the sign-in with the current URL', () => {
    const { coordinator, store } = setup(OPERATOR);

    coordinator.handle('ended', 'key-operator');
    coordinator.handle('ended', 'key-operator');
    coordinator.handle('ended', 'key-operator');

    expect(store.authenticated()).toBe(false);
    expect(notices()).toEqual(['navigation.Session.ExpiredNotice']);
    expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
    expect(assignedHref).toBe('http://localhost:8080/api/auth/login');
  });

  it('never records /sign-out as the return route', () => {
    const { coordinator } = setup(OPERATOR, '/sign-out');

    coordinator.handle('ended', 'key-operator');

    expect(sessionStorage.getItem('redirectURL')).toBeNull();
  });
});

describe('SessionRecoveryCoordinatorService — issuer not available', () => {
  it('keeps the session and the page, and shows one notice', () => {
    const { coordinator, store, state } = setup(OPERATOR);

    coordinator.handle('unavailable', 'key-operator');
    coordinator.handle('unavailable', 'key-operator');

    expect(store.authenticated()).toBe(true);
    expect(assignedHref).toBe('');
    expect(state).not.toHaveBeenCalled();
    // One toast id: the second call replaces the first notice instead of stacking another one.
    expect(
      new Set(toastInfo.mock.calls.map((call: unknown[]) => (call[1] as { id: string }).id)).size,
    ).toBe(1);
    expect(new Set(notices())).toEqual(new Set(['navigation.Session.UnavailableNotice']));
  });
});

describe('SessionRecoveryCoordinatorService — the first read of the session failed', () => {
  function neverRead() {
    TestBed.configureTestingModule({
      providers: [
        SessionStore,
        SessionRecoveryCoordinatorService,
        { provide: BrowserSessionApi, useValue: {} },
        { provide: LandingResolverService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      ],
    });
    return TestBed.inject(SessionRecoveryCoordinatorService);
  }

  const options = () =>
    toastInfo.mock.calls[0][1] as {
      duration?: number;
      action?: { label: string; onClick: () => void };
    };

  it('keeps the notice until the user acts, with a way to try again', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    neverRead().notifyUnavailable();

    expect(notices()).toEqual(['navigation.Session.UnavailableNotice']);
    expect(options().duration).toBe(Number.POSITIVE_INFINITY);
    expect(options().action?.label).toBe('navigation.Session.Retry');
    expect(reload).not.toHaveBeenCalled();

    options().action?.onClick();

    expect(reload).toHaveBeenCalledOnce();
  });

  it('keeps the short notice for a failure during use', () => {
    const { coordinator } = setup(OPERATOR);

    coordinator.handle('unavailable', 'key-operator');

    expect(options().duration).toBeUndefined();
    expect(options().action).toBeUndefined();
  });
});

describe('SessionRecoveryCoordinatorService — a refusal that carries no reason', () => {
  it('takes the terminal path when the session ended', async () => {
    const { coordinator, store, answer } = setup(OPERATOR);

    const explained = coordinator.explainRefusal('key-operator');
    answer(ANONYMOUS);

    await expect(explained).resolves.toBe(true);
    expect(store.authenticated()).toBe(false);
    expect(notices()).toEqual(['navigation.Session.ExpiredNotice']);
    expect(assignedHref).toBe('http://localhost:8080/api/auth/login');
  });

  it('follows the identity change that another tab made', async () => {
    const { coordinator, store, state, apply } = setup(OPERATOR);
    state.mockImplementation(() => of(IMPERSONATED));

    await expect(coordinator.explainRefusal('key-operator')).resolves.toBe(true);
    await new Promise((resolve) => setTimeout(resolve));

    expect(store.identityKey()).toBe('key-target');
    expect(apply).toHaveBeenCalledExactlyOnceWith(null);
    expect(notices()).toEqual(['navigation.Session.IdentityChangedNotice']);
  });

  it('says nothing and changes nothing when the session still holds that identity', async () => {
    const { coordinator, store, apply, answer } = setup(OPERATOR);

    const explained = coordinator.explainRefusal('key-operator');
    answer(OPERATOR);

    await expect(explained).resolves.toBe(false);
    expect(store.authenticated()).toBe(true);
    expect(apply).not.toHaveBeenCalled();
    expect(notices()).toEqual([]);
    expect(assignedHref).toBe('');
  });

  it('informs of the failed operation without a read when this tab already left the identity', async () => {
    const { coordinator, state } = setup(IMPERSONATED);

    await expect(coordinator.explainRefusal('key-operator')).resolves.toBe(true);

    expect(state).not.toHaveBeenCalled();
    expect(notices()).toEqual(['navigation.Session.OperationNotCompletedNotice']);
  });

  it('adds no notice after the session already ended', async () => {
    const { coordinator, store, state } = setup(OPERATOR);
    store.clear();

    await expect(coordinator.explainRefusal('key-operator')).resolves.toBe(true);

    expect(state).not.toHaveBeenCalled();
    expect(notices()).toEqual([]);
  });

  it('says that the service is not available when the state cannot be read', async () => {
    const { coordinator, store, answers } = setup(OPERATOR);

    const explained = coordinator.explainRefusal('key-operator');
    answers.error(new Error('offline'));

    await expect(explained).resolves.toBe(true);
    expect(store.authenticated()).toBe(true);
    expect(notices()).toEqual(['navigation.Session.UnavailableNotice']);
  });
});

describe('SessionRecoveryCoordinatorService — identity changed', () => {
  it('reads the state once for concurrent failures, reloads and gives one notice', async () => {
    const { coordinator, store, state, apply, answer } = setup(IMPERSONATED);

    coordinator.handle('identity-changed', 'key-target');
    coordinator.handle('identity-changed', 'key-target');
    answer({ ...OPERATOR, identityKey: 'key-operator-2' });
    await Promise.resolve();
    // A failure of the previous identity that arrives after the change was followed.
    coordinator.handle('identity-changed', 'key-target');

    expect(state).toHaveBeenCalledTimes(1);
    expect(store.identityKey()).toBe('key-operator-2');
    expect(apply).toHaveBeenCalledExactlyOnceWith(null);
    expect(notices()).toEqual(['navigation.Impersonation.EndedNotice']);
    // The id the header uses too, so both speaking about one transition show one notice.
    expect(toastInfo.mock.calls[0][1]).toEqual({ id: IMPERSONATION_ENDED_TOAST_ID });
    expect(assignedHref).toBe('');
  });

  it('says that the session changed when another tab started an impersonation', async () => {
    const { coordinator, store, apply, answer } = setup(OPERATOR);

    coordinator.handle('identity-changed', 'key-operator');
    answer(IMPERSONATED);
    await Promise.resolve();

    expect(store.accountId()).toBe('target-1');
    expect(apply).toHaveBeenCalledExactlyOnceWith(null);
    expect(notices()).toEqual(['navigation.Session.IdentityChangedNotice']);
  });

  it('says that the session changed when the impersonation gave way to another user', async () => {
    const { coordinator, answer } = setup(IMPERSONATED);

    coordinator.handle('identity-changed', 'key-target');
    answer({ ...OPERATOR, accountId: 'somebody-else', identityKey: 'key-other' });
    await Promise.resolve();

    expect(notices()).toEqual(['navigation.Session.IdentityChangedNotice']);
  });

  it('informs of an operation sent under an identity that this tab already left', () => {
    const { coordinator, state, apply } = setup(IMPERSONATED);

    coordinator.handle('identity-changed', 'key-operator');
    coordinator.handle('identity-changed', 'key-operator');

    expect(state).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(notices()).toEqual(['navigation.Session.OperationNotCompletedNotice']);
  });

  it('takes the terminal path when the state read finds no session', async () => {
    const { coordinator, store, answer } = setup(OPERATOR);

    coordinator.handle('identity-changed', 'key-operator');
    answer(ANONYMOUS);
    await Promise.resolve();

    expect(store.authenticated()).toBe(false);
    expect(notices()).toEqual(['navigation.Session.ExpiredNotice']);
    expect(assignedHref).toBe('http://localhost:8080/api/auth/login');
  });

  it('keeps the state and says it is not available when the state cannot be read', async () => {
    const { coordinator, store, apply, answers, state } = setup(OPERATOR);

    coordinator.handle('identity-changed', 'key-operator');
    answers.error(new Error('offline'));
    await new Promise((resolve) => setTimeout(resolve));

    expect(store.identityKey()).toBe('key-operator');
    expect(apply).not.toHaveBeenCalled();
    expect(notices()).toEqual(['navigation.Session.UnavailableNotice']);
    // The flight is over: the next failure reads again.
    coordinator.handle('identity-changed', 'key-operator');
    expect(state).toHaveBeenCalledTimes(2);
  });
});
