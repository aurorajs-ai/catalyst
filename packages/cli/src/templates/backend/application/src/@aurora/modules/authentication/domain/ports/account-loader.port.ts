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
}

export interface IAccountLoader {
  loadById(
    accountId: string,
    options?: IAccountLoaderOptions,
  ): Promise<AuthenticatedAccount | null>;
}
