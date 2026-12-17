import { IamAccount, IamAccountTypeEnum, IamRole, IamTenant } from '@api/graphql.js';
import {
  IamFindAccountService,
  IamGetAccountsService,
  IamUpdateAccountByIdService,
} from '@app/iam/account/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  iamCreatePermissionsFromRoles,
  iamResolveAccountAncestorTenants,
  iamResolveAccountTenants,
} from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import type {
  AuthenticatedAccount,
  IAccountLoader,
  IAccountLoaderOptions,
} from '@aurora/modules/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type IAccountCacheInvalidator,
  type ServiceAccountLookup,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';

@Injectable()
export class IamAccountLoaderAdapter implements IAccountLoader {
  private readonly logger = new Logger(IamAccountLoaderAdapter.name);

  constructor(
    private readonly findAccount: IamFindAccountService,
    private readonly getAccounts: IamGetAccountsService,
    private readonly updateAccountById: IamUpdateAccountByIdService,
    private readonly getRoles: IamGetRolesService,
    private readonly getTenants: IamGetTenantsService,
    // Cross-BC port (authentication is the supplier; this loader is the consumer). Provided
    // app-wide by the @Global() BridgesModule — no module import needed here.
    @Inject(ACCOUNT_CACHE_INVALIDATOR)
    private readonly accountCacheInvalidator: IAccountCacheInvalidator,
  ) {}

  async loadById(
    accountId: string,
    options?: IAccountLoaderOptions,
  ): Promise<AuthenticatedAccount | null> {
    // Main query: always shallow roles (no nested permissions include).
    // Sibling collection includes (roles × tenants) produce a cartesian product;
    // pulling permissions here multiplied to 511 perms × 15 tenants = 7 665 rows
    // and ~291 MB serialized per login. The permissions are loaded separately below
    // on the refresh path only.
    const account = await this.findAccount.main({
      where: { id: { eq: accountId } },
      relations: { user: true, roles: true, tenants: true },
    } satisfies QueryStatement);

    if (!account) return null;

    // Both refreshes below accumulate their result here instead of returning early,
    // so a failure in one NEVER short-circuits the other — the two denormalizations are
    // independent by design (dPermissions costs a roles query, dTenants costs a full
    // tenant-table read; a caller may want either without paying for both).
    const overrides: Partial<IamAccount> = {
      ...(await this.refreshPermissions(account, options?.refreshPermissions)),
      ...(await this.refreshTenants(account, options?.refreshTenants)),
    };

    if (Object.keys(overrides).length === 0) {
      return mapToAuthenticatedAccount(account);
    }

    // `account` is a Sequelize model instance at runtime whose column values are backed by
    // `dataValues` getters, NOT own enumerable properties. Spreading `{ ...account }` loses
    // those getter values (e.g. `id` becomes undefined). Re-serialising through
    // JSON.parse(JSON.stringify()) forces all getter-backed values into own properties of a
    // plain object before applying whichever refresh(es) actually changed something.
    const plain = JSON.parse(JSON.stringify(account)) as IamAccount;
    return mapToAuthenticatedAccount({ ...plain, ...overrides });
  }

  /**
   * Opt-in recompute path (D1): load roles WITH permissions in a separate decoupled
   * query, recompute dPermissions, persist only if changed (D2), fail-soft on any
   * error (D3). Returns the override to apply, or an empty object when nothing changed.
   *
   * @rule BR-IAM-ACCOUNT-007
   */
  private async refreshPermissions(
    account: IamAccount,
    mode: IAccountLoaderOptions['refreshPermissions'],
  ): Promise<Partial<IamAccount>> {
    if (mode !== true && mode !== 'strict') return {};

    try {
      const shallowRoles = (account.roles ?? []).filter(
        (role): role is IamRole => role !== null && role !== undefined,
      );

      // Load roles with permissions only when there are roles to query.
      // Skipping the query when roleIds is empty avoids a `WHERE id IN ()` which
      // is invalid on some databases and semantically wrong in all of them.
      let rolesWithPermissions: IamRole[] = [];
      if (shallowRoles.length > 0) {
        const roleIds = shallowRoles.map((role) => role.id);

        rolesWithPermissions = await this.getRoles.main({
          where: { id: { in: roleIds } },
          relations: { permissions: true },
        } satisfies QueryStatement);
      }

      const recomputed = iamCreatePermissionsFromRoles(rolesWithPermissions);

      // Stays on `Obj.diff`, not `Obj.diffAtomic`: this is change DETECTION, not an update
      // payload, so HR-PERSISTENCE-001 does not apply. The result is never written — only
      // its key count is read.
      //
      // D2: write-only-if-changed. Use symmetric key comparison: Obj.diff only iterates
      // keys present in `recomputed`, so an orphan key that exists only in `stored` (e.g. a
      // detached role's [roleId] entry) would produce an empty diff → false negative.
      // Checking key counts first catches that case. `recomputed` is sorted at its source
      // (`iamCreatePermissionsFromRoles`), so the same set in another order compares equal and
      // writes nothing; a stored snapshot written before that is unsorted and is rewritten once.
      // @rule BR-IAM-ACCOUNT-007
      const stored = (account.dPermissions ?? {}) as Record<string, string[]>;
      const valueDiff = Obj.diff(recomputed, stored);
      const hasChanges =
        Object.keys(recomputed).length !== Object.keys(stored).length ||
        Object.keys(valueDiff).length > 0;

      if (!hasChanges) return {};

      await this.updateAccountById.main(
        { id: account.id, dPermissions: recomputed },
        undefined,
        undefined,
      );
      // This write bypasses IamUpdateAccountByIdHandler (it goes straight through the
      // service), so `@EmitEvent('iam.account.updated')` never fires for it — evict the
      // authentication cache directly, or a role-permission drift corrected here would stay
      // masked in an already-cached session for up to CACHE_TTL_MS.
      await this.invalidateAuthenticationCache(account.id);
      return { dPermissions: recomputed };
    } catch (error) {
      const strict = mode === 'strict';
      this.logger.error(
        strict
          ? `[IamAccountLoaderAdapter] dPermissions refresh failed for account ${account.id} — 'strict' mode: rejecting instead of serving a possibly-stale snapshot`
          : `[IamAccountLoaderAdapter] dPermissions refresh failed for account ${account.id} — falling back to stored snapshot`,
        error instanceof Error ? error.stack : String(error),
      );

      // 'strict': the caller demanded proof the refresh happened (e.g. a security veto about
      // to read dPermissions). Rethrow rather than risk evaluating stale data.
      if (strict) throw error;

      // D3: fail-soft (the default `true` mode). Fall through to return the stored snapshot.
      // Token issuance MUST NOT fail because the denormalization refresh failed.
      return {};
    }
  }

  /**
   * Opt-in recompute path for dTenants and dAncestorTenants — same shape as `refreshPermissions`, kept as its own
   * try/catch (not nested inside it) so the two refreshes are independent in failure
   * (design D2): one throwing must never suppress the other. Returns the override to apply,
   * or an empty object when nothing changed.
   *
   * @rule BR-IAM-ACCOUNT-015
   * @rule BR-IAM-ACCOUNT-023 — dAncestorTenants is recomputed here with dTenants, in one write.
   * @rule BR-IAM-ACCOUNT-007 — runs only when the caller asks (`refreshTenants`); the per-request
   *   load never reaches it, so no tenant query is issued there.
   */
  private async refreshTenants(
    account: IamAccount,
    mode: IAccountLoaderOptions['refreshTenants'],
  ): Promise<Partial<IamAccount>> {
    if (mode !== true && mode !== 'strict') return {};

    try {
      // `account.tenants` is the account's DIRECT tenant assignment (the m2m pivot), not
      // the denormalized `dTenants` snapshot being refreshed here — the same distinction
      // the create/update handlers make between `payload.tenantIds` and the derived value.
      const directTenantIds = (account.tenants ?? [])
        .filter((tenant): tenant is IamTenant => tenant !== null && tenant !== undefined)
        .map((tenant) => tenant.id);

      // One read of the tenant table serves both derivations (descendants for `dTenants`,
      // ancestors for `dAncestorTenants`); ancestors are needed whatever the flag, so only an
      // account with no direct tenant skips it.
      let tenantRows: IamTenant[] = [];
      if (directTenantIds.length > 0) {
        tenantRows = await this.getTenants.main();
      }

      const recomputedTenants = iamResolveAccountTenants(
        directTenantIds,
        tenantRows,
        Boolean(account.hasAddChildTenants),
      );
      const recomputedAncestors = iamResolveAccountAncestorTenants(directTenantIds, tenantRows);

      // Same reasoning as the permission refresh: this is change DETECTION, its result is
      // never written, so HR-PERSISTENCE-001 does not apply — Obj.diff stays correct here.
      // Unlike dPermissions, NEITHER side here has a stable order: `directTenantIds`
      // comes from a relation load and `stored` from whatever order a previous save
      // persisted. Obj.diff compares arrays index by index, so it must run against SORTED
      // copies — comparing the raw arrays would report a change (and write) on every token
      // issuance for a same-membership reorder.
      const changes: Partial<IamAccount> = {};
      if (this.hasSetChanged(recomputedTenants, account.dTenants)) {
        changes.dTenants = recomputedTenants;
      }
      if (this.hasSetChanged(recomputedAncestors, account.dAncestorTenants)) {
        changes.dAncestorTenants = recomputedAncestors;
      }

      if (Object.keys(changes).length === 0) return {};

      await this.updateAccountById.main({ id: account.id, ...changes }, undefined, undefined);
      // Same reasoning as the dPermissions refresh: this write never emits
      // `iam.account.updated`, so the authentication cache needs an explicit evict here.
      await this.invalidateAuthenticationCache(account.id);
      return changes;
    } catch (error) {
      const strict = mode === 'strict';
      this.logger.error(
        strict
          ? `[IamAccountLoaderAdapter] tenant refresh failed for account ${account.id} — 'strict' mode: rejecting instead of serving a possibly-stale snapshot`
          : `[IamAccountLoaderAdapter] tenant refresh failed for account ${account.id} — falling back to stored snapshot`,
        error instanceof Error ? error.stack : String(error),
      );

      if (strict) throw error;
      return {};
    }
  }

  /** Set comparison of two id lists, both unordered: runs `Obj.diff` against sorted copies. */
  private hasSetChanged(recomputed: string[], stored: string[] | null | undefined): boolean {
    const sortedStored = [...(stored ?? [])].sort();
    const sortedRecomputed = [...recomputed].sort();
    return (
      sortedRecomputed.length !== sortedStored.length ||
      Object.keys(Obj.diff(sortedRecomputed, sortedStored)).length > 0
    );
  }

  /**
   * SERVICE account of an OAuth client. `limit: 2` is enough to tell one from many; the cardinality
   * policy (what to do with `none` / `ambiguous`) belongs to the consumer, this only reports.
   * The single match goes through `loadById`, so the dPermissions/dTenants refresh, the
   * change-only write and the cache eviction are the existing ones, not a second copy.
   *
   * @rule BR-IAM-ACCOUNT-007
   * @rule BR-OAUTH-ACCESSTOKEN-007
   */
  async loadServiceAccountByClientId(
    clientId: string,
    options?: IAccountLoaderOptions,
  ): Promise<ServiceAccountLookup> {
    const accounts = await this.getAccounts.main({
      where: {
        type: { eq: IamAccountTypeEnum.SERVICE },
        clientId: { eq: clientId },
        isActive: { eq: true },
      },
      limit: 2,
    } satisfies QueryStatement);

    if (accounts.length === 0) return { kind: 'none' };
    if (accounts.length > 1) return { kind: 'ambiguous', count: accounts.length };

    // The row can be deleted between the lookup and this load.
    const account = await this.loadById(accounts[0].id, options);
    return account ? { kind: 'found', account } : { kind: 'none' };
  }

  /** Best-effort: a cache eviction failure must never fail token issuance. */
  private async invalidateAuthenticationCache(accountId: string): Promise<void> {
    try {
      await this.accountCacheInvalidator.invalidate(accountId);
    } catch (error) {
      this.logger.warn(
        `Failed to invalidate cached account ${accountId} after a dPermissions/dTenants refresh: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

/**
 * Exported (not adapter-private) so caller-fixture builders in handler specs can derive an
 * `AuthenticatedAccount` from a fake `IamAccount` instead of fabricating the principal shape on
 * a cast literal — a field the mapper forgets to carry then fails the test that consumes it,
 * instead of silently defaulting to `undefined` at runtime.
 */
export function mapToAuthenticatedAccount(account: IamAccount): AuthenticatedAccount {
  const permissions = (account.dPermissions ?? {}) as Record<string, string[]>;
  const allPermissions = Array.isArray(permissions.all) ? permissions.all : [];

  return {
    id: account.id,
    clientId: account.clientId ?? null,
    email: account.email ?? null,
    username: account.username,
    isActive: account.isActive,
    scopes: (account.scopes ?? []) as string[],
    dApplicationCodes: (account.dApplicationCodes ?? []) as string[],
    dPermissions: { ...permissions, all: allPermissions },
    dTenants: account.dTenants ?? [],
    dAncestorTenants: account.dAncestorTenants ?? [],
    hasAddChildTenants: Boolean(account.hasAddChildTenants),
    meta: (account.meta ?? null) as Record<string, unknown> | null,
    roles: (account.roles ?? []).map((role) => ({
      id: role!.id,
      name: role!.name,
      defaultRedirection: role!.defaultRedirection ?? null,
      hasHiddenVerticalNavigation: role!.hasHiddenVerticalNavigation ?? null,
    })),
    tenants: (account.tenants ?? []).map((tenant) => ({
      id: tenant!.id,
      name: tenant!.name,
    })),
    user: account.user
      ? {
          id: account.user.id,
          name: account.user.name,
          surname: account.user.surname ?? null,
          langId: account.user.langId ?? null,
          mobile: account.user.mobile ?? null,
          meta: (account.user.meta ?? null) as Record<string, unknown> | null,
        }
      : null,
    createdAt: serializeDate(account.createdAt),
    updatedAt: serializeDate(account.updatedAt),
    deletedAt: serializeDate(account.deletedAt),
    // Every account loaded from IAM starts as a normal (non-impersonated) principal.
    // `impersonatedBy` and `audience` are populated only per-request, downstream, by the
    // authentication strategy from the presented token's `act` / `aud` claims — never here.
    impersonatedBy: null,
    audience: null,
  };
}

function serializeDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
}
