/** `sessionLoginGuard`: the `AUTH_GUARD` of both strategies. */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { AuthenticationService } from '../../shared/authentication.service';
import { SessionRecoveryCoordinatorService } from '../../shared/session-recovery-coordinator.service';
import { sessionLoginGuard } from './session-login.guard';

let assignedHref: string;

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
});

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function run(check: () => Observable<boolean>, url: string) {
  const notifyUnavailable = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthenticationService, useValue: { check } },
      { provide: SessionRecoveryCoordinatorService, useValue: { notifyUnavailable } },
    ],
  });
  const result = firstValueFrom(
    TestBed.runInInjectionContext(() =>
      sessionLoginGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as Observable<boolean>,
  );
  return { result, notifyUnavailable };
}

describe('sessionLoginGuard', () => {
  it('lets a live session through', async () => {
    const { result } = run(() => of(true), '/iam/accounts');

    expect(await result).toBe(true);
    expect(assignedHref).toBe('');
  });

  it('stores redirectURL and navigates to the backend login without a session', async () => {
    const { result } = run(() => of(false), '/iam/accounts');

    expect(await result).toBe(false);
    expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
    expect(sessionStorage.length).toBe(1);
    expect(assignedHref).toBe('http://localhost:8080/api/auth/login');
  });

  it('never stores /sign-out', async () => {
    sessionStorage.setItem('redirectURL', '/iam/accounts');
    const { result } = run(() => of(false), '/sign-out');

    await result;

    expect(sessionStorage.getItem('redirectURL')).toBeNull();
    expect(assignedHref).toContain('/auth/login');
  });

  it('does not read a failed state read as a sign-out: notice, no login', async () => {
    const { result, notifyUnavailable } = run(
      () => throwError(() => new Error('offline')),
      '/iam/accounts',
    );

    expect(await result).toBe(false);
    expect(notifyUnavailable).toHaveBeenCalledOnce();
    expect(assignedHref).toBe('');
  });
});
