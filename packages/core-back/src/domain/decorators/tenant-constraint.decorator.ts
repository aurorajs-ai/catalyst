import { isEmpty } from 'lodash';
import {
  LOGICAL_OPERATOR,
  QueryStatement,
  WHERE_OPERATOR,
  WhereClause,
} from '../persistence/query-dsl';
import { resolveTenantScopedAccount } from './tenant-scope-account';

export interface TenantConstraintOptions {
  /** Positional index of the {@link TenantScopedAccount} argument. Default matches
   * `main(account, queryStatement, constraint, meta)`. */
  accountIndex?: number;
  /** Positional index of the caller-supplied `constraint` (a `QueryStatement`) argument. */
  constraintIndex?: number;
  /** The aggregate's tenant column name, as measured by the generator. */
  targetProperty?: string;
  /** `true` when the tenant column holds a SET of tenants (`overlap`); `false` for a single
   * tenant value (`in`). */
  isArray?: boolean;
}

/**
 * Method decorator that scopes a READ operation to the caller's tenant list. Builds a NEW
 * `constraint` object and assigns it into `args[constraintIndex]` — it never `_.merge`s into the
 * caller's own object (design D3): lodash's `merge` combines arrays BY INDEX, which would land the
 * tenant predicate on only the FIRST operand of a caller-supplied disjunction, leaving every other
 * operand to run unscoped. Building `{ and: [callerWhere, tenantWhere] }` keeps the caller's whole
 * `where` — disjunction included — as one indivisible operand the tenant predicate always applies
 * alongside.
 *
 * Fails closed: no principal at `accountIndex` throws {@link TenantScopeMisconfiguredError} and the
 * wrapped method is never invoked (a bug in the emitted code, not a caller mistake — design D7). An
 * account whose `dTenants` is empty is NOT a misconfiguration: the method still runs, but the
 * emitted predicate (`in: []` / `overlap: []`) matches no row.
 *
 * @example
 * @TenantConstraint()
 * async main(account, queryStatement, constraint, meta) { }
 *
 * @example
 * // sum/max/min shape: `field` occupies index 0, pushing account/constraint over.
 * @TenantConstraint({ accountIndex: 1, constraintIndex: 3 })
 * async main(field, account, queryStatement, constraint) { }
 */
export function TenantConstraint(options?: TenantConstraintOptions): MethodDecorator {
  const {
    accountIndex = 0,
    constraintIndex = 2,
    targetProperty = 'tenantId',
    isArray = false,
  } = options ?? {};

  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const account = resolveTenantScopedAccount(args, accountIndex, 'TenantConstraint');

      const tenantWhere: WhereClause = isArray
        ? { [targetProperty]: { [WHERE_OPERATOR.OVERLAP]: account.dTenants } }
        : { [targetProperty]: { [WHERE_OPERATOR.IN]: account.dTenants } };

      const callerConstraint = (args[constraintIndex] as QueryStatement | undefined) ?? {};

      const nextConstraint: QueryStatement = {
        ...callerConstraint,
        where: isEmpty(callerConstraint.where)
          ? tenantWhere
          : { [LOGICAL_OPERATOR.AND]: [callerConstraint.where, tenantWhere] },
      };

      args[constraintIndex] = nextConstraint;

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
