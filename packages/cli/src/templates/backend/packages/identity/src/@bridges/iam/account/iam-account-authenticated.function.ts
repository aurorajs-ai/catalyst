import type { IamAccount } from '@api/graphql.js';
import type { AuthenticatedAccount } from '@aurora/modules/index.js';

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
