import { Arr } from '../shared/arr';
import { resolveTenantScopedAccount } from './tenant-scope-account';
import { TenantScopeMissingPropertyError, TenantScopeViolationError } from './tenant-scope.errors';

export interface TenantPolicyOptions {
  /** Positional index of the write payload. Default matches the payload-first signature
   * `main(payload, account, …)`. Flips the legacy default of `1` — see design D5. */
  payloadIndex?: number;
  /** Positional index of the {@link TenantScopedAccount} argument. */
  accountIndex?: number;
  /** The aggregate's tenant column name, as measured by the generator. */
  targetProperty?: string;
  /** `true` when the tenant column holds a SET of tenants (containment check via
   * `Arr.contained`); `false` for a single tenant value (membership check). */
  isArray?: boolean;
}

function isInScope(value: unknown, dTenants: string[], isArray: boolean): boolean {
  if (isArray) {
    return Array.isArray(value) && Arr.contained(value as string[], dTenants);
  }
  return typeof value === 'string' && dTenants.includes(value);
}

/**
 * Method decorator that rejects a WRITE whose payload targets a tenant outside the caller's
 * tenant scope, BEFORE the wrapped method (and therefore any persistence) runs. A bulk payload
 * (an array) is rejected in full the moment ANY item is out of scope or missing the tenant
 * property — no partial acceptance.
 *
 * Fails closed the same way `@TenantConstraint` does: no principal at `accountIndex` throws
 * {@link TenantScopeMisconfiguredError} (a misconfiguration of the emitted code); an account
 * present with an EMPTY `dTenants` rejects every payload via the ordinary containment/membership
 * check, since nothing can be a member of an empty scope.
 *
 * Does NOT carry the legacy multipart `normalizePayload` helper (design D7): no generated write
 * template emits a multipart endpoint, so that helper would be untested code guarding a case the
 * generator cannot produce.
 *
 * @example
 * @TenantPolicy()
 * async main(payload, account, meta?) { }
 */
export function TenantPolicy(options?: TenantPolicyOptions): MethodDecorator {
  const {
    payloadIndex = 0,
    accountIndex = 1,
    targetProperty = 'tenantId',
    isArray = false,
  } = options ?? {};

  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const account = resolveTenantScopedAccount(args, accountIndex, 'TenantPolicy');

      const payload = args[payloadIndex];
      const items = Array.isArray(payload) ? payload : [payload];

      for (const item of items) {
        const value = (item as Record<string, unknown> | null | undefined)?.[targetProperty];
        if (value === undefined) {
          throw new TenantScopeMissingPropertyError({ property: targetProperty });
        }
        if (!isInScope(value, account.dTenants, isArray)) {
          throw new TenantScopeViolationError({ property: targetProperty });
        }
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
