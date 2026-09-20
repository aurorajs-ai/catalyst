import { Arr } from '../shared/arr.js';
import { resolveTenantScopedAccount } from './tenant-scope-account.js';
import {
  TenantScopeMissingPropertyError,
  TenantScopeViolationError,
} from './tenant-scope.errors.js';

export interface TenantPolicyOptions {
  /** Positional index of the write payload. Default matches the payload-first signature
   * `main(payload, account, …)`. Flips the legacy default of `1` — see design D5. */
  payloadIndex?: number;
  /** Positional index of the {@link TenantScopedAccount} argument. */
  accountIndex?: number;
  /** The aggregate's tenant column name, as measured by the generator. */
  targetProperty?: string;
  /** `true` when the tenant column holds a SET of tenants (containment check via
   * `Arr.contained`, guarded so an EMPTY payload set is always rejected — `Arr.contained` itself
   * treats the empty set as vacuously contained in anything, which is the wrong answer for a
   * security guard); `false` for a single tenant value (membership check). */
  isArray?: boolean;
  /** `true` (default) rejects a payload that OMITS `targetProperty` — the safe behaviour, and the
   * only correct one for a CREATE (the tenant value decides where the row is BORN, so its absence
   * is never harmless). Generated UPDATE templates pass `false`: on an update the row is already
   * scoped by `@TenantConstraint` (WHICH row is touched), so an absent tenant property means "do
   * not touch it" — Obj.diffAtomic drops an `undefined` key — and demanding a value would reject
   * an ordinary partial update (e.g. "change the phone number") that never meant to move the row.
   * A PRESENT value that is out of scope is still rejected on both create and update — this
   * option only changes what happens when the property is missing entirely. */
  requireProperty?: boolean;
}

function isInScope(value: unknown, dTenants: string[], isArray: boolean): boolean {
  if (isArray) {
    // `Arr.contained([], anything)` is vacuously true — every element of the empty set is
    // trivially "contained" in any other set (Arr.contained is a general-purpose helper and this
    // is its correct, unrelated set-theoretic behaviour; see `arr.ts`). Left unguarded, a payload
    // naming NO tenant (`tenantIds: []`) would be treated as "in scope for every caller",
    // including one whose OWN `dTenants` is empty — the empty array is a MISSING scope, never a
    // universally-matching one, so it is rejected here explicitly, before `Arr.contained` runs.
    return Array.isArray(value) && value.length > 0 && Arr.contained(value as string[], dTenants);
  }
  return typeof value === 'string' && dTenants.includes(value);
}

/**
 * Method decorator that rejects a WRITE whose payload targets a tenant outside the caller's
 * tenant scope, BEFORE the wrapped method (and therefore any persistence) runs. A bulk payload
 * (an array) is rejected in full the moment ANY item is out of scope — no partial acceptance.
 *
 * A payload that OMITS the tenant property is rejected as a bad request by default
 * (`requireProperty: true`, the safe behaviour for CREATE, where the tenant value decides where
 * the row is born). Generated UPDATE templates pass `requireProperty: false`: there the row is
 * already scoped by `@TenantConstraint`, so an absent tenant property means "leave it as is", not
 * "unrestricted" — a PRESENT value is still checked against the caller's scope either way.
 *
 * Fails closed the same way `@TenantConstraint` does: no principal at `accountIndex` throws
 * {@link TenantScopeMisconfiguredError} (a misconfiguration of the emitted code); an account
 * present with an EMPTY `dTenants` rejects every payload via the ordinary containment/membership
 * check, since nothing can be a member of an empty scope. Symmetrically, for a multi-valued
 * (`isArray: true`) column, an EMPTY payload tenant array is ALSO rejected, regardless of the
 * caller's own scope — `Arr.contained([], anything)` is vacuously `true`, so without an explicit
 * guard a payload naming NO tenant would pass for every caller; `report-tenant.scoper.ts` treats
 * an empty scope the same way (reject, never "unrestricted"), and this decorator must not
 * disagree with it about what an empty scope means.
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
    requireProperty = true,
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
          // An UPDATE opts out via `requireProperty: false` — the row is already scoped by
          // `@TenantConstraint`, so "not sent" means "do not touch it", not "unrestricted".
          if (!requireProperty) continue;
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
