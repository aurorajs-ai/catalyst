import { computed, inject, Injectable, signal } from '@angular/core';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { type IamAccount } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { catchError, of, Subject, switchMap } from 'rxjs';
import { meAccountQuery } from '../data-access/account.graphql';

/**
 * IAM adapter for the `CurrentAccountService` port: loads the authenticated account via the IAM
 * `iamMeAccount` query and exposes it as display-ready signals. Wired in `aurora.provider.ts`.
 * Best-effort: a failed load leaves the signals blank so the shell renders a neutral placeholder.
 *
 * ## Permission surface
 *
 * On a resolved `iamMeAccount`, `dPermissions.all` (a `string[]` inside the `JSON` scalar) is read
 * into `permissions` and `permissionsLoaded` flips to `true`. On a failed query, `permissions`
 * stays empty but `permissionsLoaded` still flips `true` — best-effort, never stalls consumers.
 *
 * `dPermissions` is typed as `Scalars['JSON']['output']` (i.e. `any`). We narrow `dPermissions.all`
 * to `string[]` with a local type guard rather than a double cast, per HR-ACL-001.
 */
@Injectable()
export class CurrentAccountIamAdapter extends CurrentAccountService {
  private readonly apollo = inject(Apollo);
  private readonly account = signal<IamAccount | null>(null);
  private readonly permissionsSig = signal<readonly string[]>([]);
  private readonly permissionsLoadedSig = signal(false);
  private readonly loadedSig = signal(false);
  /**
   * Fires one `load()` request through a `switchMap`: two `load()` calls can overlap in
   * production (the initializer's edge-triggered load races the landing
   * resolver's own re-armed load on first sign-in; an impersonate() shortly after login is
   * another window). Subscribing per call independently let whichever response arrived LAST win,
   * even an OLDER (now-stale) one. `switchMap` cancels the older in-flight request the moment a
   * newer `load()` fires, so only the LATEST request's response is ever applied.
   */
  private readonly loadRequested = new Subject<void>();

  readonly displayName = computed(() => {
    const account = this.account();
    if (!account) return '';
    const name = account.user?.name;
    if (name) return account.user?.surname ? `${name} ${account.user.surname}` : name;
    return account.username ?? '';
  });

  readonly email = computed(() => this.account()?.email ?? '');
  readonly permissions = this.permissionsSig.asReadonly();
  readonly permissionsLoaded = this.permissionsLoadedSig.asReadonly();
  /** First role carrying a non-null value, in the server's role order. Raw — see port JSDoc. */
  readonly defaultRedirection = computed(() =>
    firstRoleRedirection(this.account()?.roles ?? null),
  );
  /** OR across every role's flag, `null` treated as `false`. */
  readonly hasHiddenVerticalNavigation = computed(() =>
    anyRoleHidesNavigation(this.account()?.roles ?? null),
  );
  readonly loaded = this.loadedSig.asReadonly();

  constructor() {
    super();
    // One long-lived subscription for the adapter's lifetime (a root-level singleton, same shape
    // as AuthenticatedInitializerRunner's effect / SessionRecoveryCoordinatorService's flights —
    // none of them tear down either). switchMap cancels the PREVIOUS in-flight query's
    // subscription the instant a new `loadRequested` fires, so an older, slower response can never
    // overwrite a newer one that already settled.
    this.loadRequested
      .pipe(
        switchMap(() =>
          this.apollo
            .query<{ iamMeAccount: IamAccount }>({ query: meAccountQuery })
            .pipe(catchError(() => of(null))),
        ),
      )
      .subscribe((result) => {
        const account = result?.data?.iamMeAccount ?? null;
        this.account.set(account);
        this.permissionsSig.set(extractPermissions(account?.dPermissions));
        this.permissionsLoadedSig.set(true);
        this.loadedSig.set(true);
      });
  }

  hasPermission(permission: string): boolean {
    if (!this.permissionsLoadedSig()) return false;
    return this.permissionsSig().includes(permission);
  }

  load(): void {
    // Re-arm BEFORE issuing the query: an impersonation swap calls load() while a PREVIOUS
    // account is still loaded, and a consumer computing the landing route must see "not ready"
    // for the whole in-flight window, not the stale previous session's readiness.
    this.loadedSig.set(false);
    this.loadRequested.next();
  }
}

/**
 * Narrows `roles` (typed by the generated `IamMeAccountQuery`, already non-`any`) to the two
 * UI-preference fields, tolerating the GraphQL-nullable array/element shape (`Maybe<...>[]`).
 */
type RoleUiPreferenceSource = ReadonlyArray<
  { defaultRedirection?: string | null; hasHiddenVerticalNavigation?: boolean | null } | null
> | null;

/**
 * The first role (in server order) whose `defaultRedirection` is non-empty, or `null`. The
 * truthy check also rejects an empty string (`''`) — not just `null`/`undefined` — because an
 * empty string is not a path and must not be treated as "this role carries a redirection".
 */
function firstRoleRedirection(roles: RoleUiPreferenceSource): string | null {
  if (!roles) return null;
  for (const role of roles) {
    if (role?.defaultRedirection) return role.defaultRedirection;
  }
  return null;
}

/** `true` when ANY role sets `hasHiddenVerticalNavigation`; a `null`/missing flag reads `false`. */
function anyRoleHidesNavigation(roles: RoleUiPreferenceSource): boolean {
  if (!roles) return false;
  return roles.some((role) => role?.hasHiddenVerticalNavigation === true);
}

/**
 * Narrows `dPermissions.all` from the GraphQL `JSON` scalar (`any`) to `string[]`.
 * Uses a runtime type guard (not a cast) per HR-ACL-001.
 *
 * `dPermissions` shape (from backend): `{ all: string[], roles: Record<string, string[]> }`.
 * We only need `all` — the flat list of all permissions the account holds.
 */
function extractPermissions(dPermissions: unknown): readonly string[] {
  if (dPermissions === null || dPermissions === undefined) return [];
  if (typeof dPermissions !== 'object') return [];

  const maybeAll = (dPermissions as Record<string, unknown>)['all'];
  if (!Array.isArray(maybeAll)) return [];

  return maybeAll.filter((item): item is string => typeof item === 'string');
}
