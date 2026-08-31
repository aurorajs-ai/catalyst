/**
 * Tests for `AuthenticationAuroraAdapterService.impersonate` / `.stopImpersonation` (design D8,
 * `frontend-account-impersonation` delta spec). Focus:
 *   - `impersonate(accountId)` runs the mutation, stacks the credential via `TokenStore`,
 *     re-materializes the session-scoped state (`CurrentAccountService.load()`), and navigates
 *     to a permitted route.
 *   - `stopImpersonation()` unwinds the stack and re-materializes the same way, with NO network
 *     call (an impersonation token cannot be revoked server-side — design D4).
 *   - A failed mutation leaves the operator's session completely untouched.
 */
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, throwError } from 'rxjs';
import { CurrentAccountService } from '../current-account.service';
import { TokenStore } from '../token-store.service';
import { AuthenticationAuroraAdapterService } from './authentication-aurora-adapter.service';

// The unit-test builder runs vitest with isolate:false, so spec files share the module
// registry — spy on the shared toast instance (per the established convention in
// aurora-graphql-error.handler.spec.ts) rather than vi.mock(), which races against earlier
// real imports of the handler under isolate:false.
let toastError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
});

afterEach(() => {
  toastError.mockRestore();
});

function makeInjector(deps: {
  mutate: ReturnType<typeof vi.fn>;
  beginImpersonation: ReturnType<typeof vi.fn>;
  endImpersonation: ReturnType<typeof vi.fn>;
  load: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
}): Injector {
  return Injector.create({
    providers: [
      { provide: Apollo, useValue: { mutate: deps.mutate } },
      { provide: Router, useValue: { navigate: deps.navigate } },
      {
        provide: TokenStore,
        useValue: {
          authenticated: () => true,
          accessToken: () => 'access',
          refreshToken: () => 'refresh',
          beginImpersonation: deps.beginImpersonation,
          endImpersonation: deps.endImpersonation,
        },
      },
      { provide: CurrentAccountService, useValue: { load: deps.load } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
    ],
  });
}

function makeService(injector: Injector): AuthenticationAuroraAdapterService {
  return runInInjectionContext(injector, () => new AuthenticationAuroraAdapterService());
}

describe('AuthenticationAuroraAdapterService — impersonate', () => {
  it('runs the mutation, stacks the credential via the token store, reloads the current account, and navigates to a permitted route', async () => {
    const mutate = vi.fn().mockReturnValue(
      of({
        data: {
          oAuthCreateImpersonateToken: {
            accessToken: 'impersonation-access-token',
            tokenType: 'Bearer',
            expiresIn: 900,
          },
        },
      }),
    );
    const beginImpersonation = vi.fn().mockReturnValue(true);
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(true);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { targetAccountId: 'target-account-id' } },
      }),
    );
    expect(beginImpersonation).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'impersonation-access-token' }),
    );
    // Session-scoped state (current account + permissions) is re-materialized for the new session.
    expect(load).toHaveBeenCalled();
    // The operator lands on a route the new session is permitted to open.
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('does NOT re-materialize or navigate, and reports failure, when the token-store swap is refused (security finding F7 — a stale stash must never look like a successful switch)', async () => {
    const mutate = vi.fn().mockReturnValue(
      of({
        data: {
          oAuthCreateImpersonateToken: {
            accessToken: 'impersonation-access-token',
            tokenType: 'Bearer',
            expiresIn: 900,
          },
        },
      }),
    );
    // The mutation SUCCEEDS, but the local swap is refused — e.g. a stale stash from a crashed
    // tab or a second concurrent impersonation attempt.
    const beginImpersonation = vi.fn().mockReturnValue(false);
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    // The caller MUST be told the switch did not actually happen.
    expect(result).toBe(false);
    // Non-tautological: if the implementation re-materialized/navigated regardless of the
    // refusal, these assertions fail — the exact bug F7 describes (silent false success).
    expect(load).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    // This refusal never touches the GraphQL error link (the mutation itself succeeded), so
    // nothing else would tell the operator — the adapter must report it itself.
    expect(toastError).toHaveBeenCalledOnce();
  });

  it('leaves the operator session untouched when the mutation fails', async () => {
    const mutate = vi.fn().mockReturnValue(throwError(() => new Error('forbidden')));
    const beginImpersonation = vi.fn();
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(false);
    // Non-tautological: if the implementation stacked the credential regardless of the error,
    // this assertion fails.
    expect(beginImpersonation).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves the operator session untouched when the mutation resolves with no data', async () => {
    const mutate = vi.fn().mockReturnValue(of({ data: null }));
    const beginImpersonation = vi.fn();
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(false);
    expect(beginImpersonation).not.toHaveBeenCalled();
  });
});

describe('AuthenticationAuroraAdapterService — stopImpersonation', () => {
  it('unwinds the stack via the token store, reloads the current account, and navigates to a permitted route, with NO network call', async () => {
    const mutate = vi.fn();
    const beginImpersonation = vi.fn();
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.stopImpersonation());

    expect(result).toBe(true);
    expect(endImpersonation).toHaveBeenCalled();
    expect(load).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/']);
    // An impersonation token cannot be revoked server-side (design D4) — rollback is purely local.
    expect(mutate).not.toHaveBeenCalled();
  });
});
