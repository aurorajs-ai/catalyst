import { TenantScopeMisconfiguredError } from './tenant-scope.errors.js';

/**
 * The account shape both tenant-scoping decorators need — nothing more. Declared structurally
 * (design D2) so this package never imports an IAM type (HR-PORTS-001): any object with a
 * `dTenants` array satisfies it, whatever the concrete account class in the consuming backend.
 */
export interface TenantScopedAccount {
  dTenants: string[];
}

/**
 * Reads the {@link TenantScopedAccount} from the declared positional index, shared by
 * `@TenantConstraint` and `@TenantPolicy` (design D5 — both decorators locate the principal the
 * same way, only the default index differs per their signature). Throws
 * {@link TenantScopeMisconfiguredError} when no valid account is there: a bug in the emitted code,
 * never a caller mistake.
 */
export function resolveTenantScopedAccount(
  args: unknown[],
  accountIndex: number,
  decorator: 'TenantConstraint' | 'TenantPolicy',
): TenantScopedAccount {
  const account = args[accountIndex] as TenantScopedAccount | undefined;
  if (!account || !Array.isArray(account.dTenants)) {
    throw new TenantScopeMisconfiguredError({ decorator, accountIndex });
  }
  return account;
}
