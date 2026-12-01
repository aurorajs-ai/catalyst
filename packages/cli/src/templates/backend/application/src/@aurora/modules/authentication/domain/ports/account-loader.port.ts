export interface AuthenticatedAccountRole {
  id: string;
  name: string;
  defaultRedirection: string | null;
  hasHiddenVerticalNavigation: boolean | null;
}

export interface AuthenticatedAccountTenant {
  id: string;
  name: string;
}

export interface AuthenticatedAccountUser {
  id: string;
  name: string;
  surname: string | null;
  langId: string | null;
  mobile: string | null;
  meta: Record<string, unknown> | null;
}

export interface AuthenticatedAccount {
  id: string;
  clientId: string | null;
  email: string | null;
  username: string;
  isActive: boolean;
  scopes: string[];
  dApplicationCodes: string[];
  dPermissions: { all: string[] } & Record<string, string[]>;
  dTenants: string[];
  /** Ancestors of the account's DIRECT tenants (denormalized, same lifecycle as `dTenants`).
   * Visibility data only: it decides which shared table views the account sees and is NOT an
   * authorization boundary — tenant-scoped data keeps reading `dTenants`. Required so the type
   * checker flags any principal builder that forgets it. */
  dAncestorTenants: string[];
  /** Whether this account's tenant scope auto-expands to descendants of its direct tenants.
   * Read by the create/update account handlers to gate widening the flag on ANOTHER account —
   * a caller may only grant it if their own principal already carries it (or holds SUDO). Must
   * be carried on every principal-building path (`mapToAuthenticatedAccount` here, and the
   * Aurora Hub consumer strategy), or the guard silently rejects every non-SUDO caller. */
  hasAddChildTenants: boolean;
  meta: Record<string, unknown> | null;
  roles: AuthenticatedAccountRole[];
  tenants: AuthenticatedAccountTenant[];
  user: AuthenticatedAccountUser | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  /** The real actor's account id when this session is an impersonation (the token carried an
   * `act` claim); `null` on a normal session. Set ONLY on the per-request copy returned by
   * `LocalProviderAdapter.validate` — never on the object written to or read from the shared
   * per-account cache (`jwt-account:${accountId}`), or every subsequent request for that account
   * — including the real user's own session — would be marked impersonated. */
  impersonatedBy: string | null;
  /** The application code the presented token was issued for (its `aud`); `null` when the
   * principal did not come from a presented token. Per-request like `impersonatedBy`: set ONLY on
   * the per-request copy returned by the strategy, never on the cached account, because the cache
   * is shared by every token of the account. Impersonation reads it to hand the new token the
   * operator's own audience. */
  audience: string | null;
}

export interface IAccountLoaderOptions {
  /** When `true`, the adapter recomputes `dPermissions` from the account's current
   * roles → permissions and persists it if changed before returning the account.
   * Fail-soft: a recompute failure never blocks the load — the stored snapshot is returned.
   * This is the mode the three token-issuance grant services use (their documented rationale:
   * a stale permission snapshot must never turn a login into a hard failure).
   *
   * `'strict'` requests the SAME recompute, but demands proof it actually happened: if the
   * refresh itself fails (roles query error, persistence error), `loadById` REJECTS instead of
   * silently falling back to the stored snapshot. Reach for this only when the caller's OWN
   * correctness depends on the refresh having succeeded — e.g. a security veto reading
   * `dPermissions` right after asking for the refresh (impersonation's V1: without `'strict'` a
   * failed refresh would let V1 evaluate a snapshot that might already be missing a
   * since-revoked privilege, silently failing OPEN).
   *
   * Leave absent or `false` for the normal (non-refresh) path. */
  refreshPermissions?: boolean | 'strict';

  /** When `true`, the adapter recomputes `dTenants` from the account's current tenant
   * assignment → `hasAddChildTenants` and persists it if changed before returning the
   * account. Independent of `refreshPermissions`, not a widening of it — the two refreshes
   * have different costs (this one reads the whole tenant table to walk descendants, the
   * permission refresh only queries the account's own roles) and an independent `'strict'`
   * severity judgement (see below). One refresh failing never suppresses the other.
   *
   * Fail-soft: a recompute failure never blocks the load — the stored snapshot is returned.
   * This is the mode the token-issuance grant services use (a stale tenant scope must never
   * turn a login into a hard failure).
   *
   * `'strict'` requests the SAME recompute, but demands proof it actually happened: if the
   * refresh itself fails (tenant query error, persistence error), `loadById` REJECTS instead
   * of silently falling back to the stored snapshot. Reach for this only when the caller's
   * OWN correctness depends on the refresh having succeeded.
   *
   * Leave absent or `false` for the normal (non-refresh) path — this is also the path every
   * request-time JWT validation call takes, so it issues NO extra query. */
  refreshTenants?: boolean | 'strict';
}

/**
 * Outcome of looking up the SERVICE account of an OAuth client. A discriminated result, not a
 * nullable or a throw: `null` could not tell `none` from `ambiguous`, and a thrown error would
 * push the OAuth error taxonomy into the account supplier. The port only reports; the consumer
 * decides how each outcome is refused.
 */
export type ServiceAccountLookup =
  | { kind: 'found'; account: AuthenticatedAccount }
  | { kind: 'none' }
  | { kind: 'ambiguous'; count: number };

export interface IAccountLoader {
  loadById(
    accountId: string,
    options?: IAccountLoaderOptions,
  ): Promise<AuthenticatedAccount | null>;

  /**
   * Looks up the single ACTIVE SERVICE account bound to `clientId` (an `OAuthClient` id).
   * `found` carries the account loaded exactly as `loadById` would load it (`options` honored);
   * `none` means no active SERVICE account (or it vanished before the load); `ambiguous`
   * reports how many matched and loads none of them — the loader never picks one.
   */
  loadServiceAccountByClientId(
    clientId: string,
    options?: IAccountLoaderOptions,
  ): Promise<ServiceAccountLookup>;
}
