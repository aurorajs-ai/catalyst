import { IamAccount, IamRole } from '@api/graphql';
import { IamFindAccountService, IamUpdateAccountByIdService } from '@app/iam/account';
import { IamGetRolesService } from '@app/iam/role';
import { iamCreatePermissionsFromRoles } from '@app/iam/shared';
import type { AuthenticatedAccount, IAccountLoader, IAccountLoaderOptions } from '@aurora/modules';
import { Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class IamAccountLoaderAdapter implements IAccountLoader {
  private readonly logger = new Logger(IamAccountLoaderAdapter.name);

  constructor(
    private readonly findAccount: IamFindAccountService,
    private readonly updateAccountById: IamUpdateAccountByIdService,
    private readonly getRoles: IamGetRolesService,
  ) {}

  async loadById(
    accountId: string,
    options?: IAccountLoaderOptions,
  ): Promise<AuthenticatedAccount | null> {
    const refreshPermissions =
      options?.refreshPermissions === true || options?.refreshPermissions === 'strict';
    const strict = options?.refreshPermissions === 'strict';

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

    // Opt-in recompute path (D1): load roles WITH permissions in a separate decoupled
    // query, recompute dPermissions, persist only if changed (D2), fail-soft on any
    // error (D3).
    if (refreshPermissions) {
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
        // Checking key counts first catches that case. Tradeoff: array element reorder still
        // triggers a redundant idempotent write — accepted, it's correct and rare.
        const stored = (account.dPermissions ?? {}) as Record<string, string[]>;
        const valueDiff = Obj.diff(recomputed, stored);
        const hasChanges =
          Object.keys(recomputed).length !== Object.keys(stored).length ||
          Object.keys(valueDiff).length > 0;

        if (hasChanges) {
          await this.updateAccountById.main(
            { id: accountId, dPermissions: recomputed },
            undefined,
            undefined,
          );
          // Return the freshened snapshot.
          // `account` is a Sequelize model instance at runtime whose column values
          // are backed by `dataValues` getters, NOT own enumerable properties.
          // Spreading `{ ...account }` loses those getter values (e.g. `id` becomes
          // undefined). Re-serialising through JSON.parse(JSON.stringify()) forces
          // all getter-backed values into own properties of a plain object before we
          // override `dPermissions` with the freshly recomputed value.
          const plain = JSON.parse(JSON.stringify(account)) as IamAccount;
          return mapToAuthenticatedAccount({ ...plain, dPermissions: recomputed });
        }
      } catch (error) {
        this.logger.error(
          strict
            ? `[IamAccountLoaderAdapter] dPermissions refresh failed for account ${accountId} — 'strict' mode: rejecting instead of serving a possibly-stale snapshot`
            : `[IamAccountLoaderAdapter] dPermissions refresh failed for account ${accountId} — falling back to stored snapshot`,
          error instanceof Error ? error.stack : String(error),
        );

        // 'strict': the caller demanded proof the refresh happened (e.g. a security veto about
        // to read dPermissions). Rethrow rather than risk evaluating stale data.
        if (strict) throw error;

        // D3: fail-soft (the default `true` mode). Fall through to return the stored snapshot.
        // Token issuance MUST NOT fail because the denormalization refresh failed.
      }
    }

    return mapToAuthenticatedAccount(account);
  }
}

function mapToAuthenticatedAccount(account: IamAccount): AuthenticatedAccount {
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
          meta: (account.user.meta ?? null) as Record<string, unknown> | null,
        }
      : null,
    createdAt: serializeDate(account.createdAt),
    updatedAt: serializeDate(account.updatedAt),
    deletedAt: serializeDate(account.deletedAt),
    // Every account loaded from IAM starts as a normal (non-impersonated) principal.
    // `impersonatedBy` is populated only per-request, downstream, by LocalProviderAdapter.validate
    // when the presented token carries an `act` claim (design D3) — never here.
    impersonatedBy: null,
  };
}

function serializeDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
}
