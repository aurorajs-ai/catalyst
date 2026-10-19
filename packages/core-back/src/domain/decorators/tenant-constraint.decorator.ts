// lodash has no named ESM exports — default import + property access (packages/core-back/CLAUDE.md).
import lodash from 'lodash';
import type { FieldSchema } from '../../modules/type-handlers/shared/type-handler.types.js';
import {
  LOGICAL_OPERATOR,
  QueryStatement,
  WHERE_OPERATOR,
  WhereClause,
} from '../persistence/query-dsl/index.js';
import {
  assertTenantScopedAggregateField,
  assertTenantScopedStatement,
} from './tenant-query-classifier.js';
import { resolveTenantScopedAccount } from './tenant-scope-account.js';

export interface TenantConstraintOptions {
  /** The aggregate's own FieldSchema. Required: an omitted schema fails type-checking instead of
   * switching the query check off. */
  fieldSchema: FieldSchema[];
  /** Positional index of the caller's `queryStatement` argument, or `null` when the signature has
   * none (`find-by-id`, `update-by-id`, `delete-by-id`). Required: a defaulted index would silently
   * leave a query unchecked. */
  queryStatementIndex: number | null;
  /** Relations (FieldSchema names) a caller may cross, ONE hop. Default empty: every relation is
   * rejected. The target of a declared relation is not tenant-scoped by this option. */
  allowedRelations?: readonly string[];
  /** Positional index of the aggregated `field` argument; set only on `sum`/`max`/`min`. */
  aggregateFieldIndex?: number;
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
  /** `true` when the tenant column is nullable. A `NULL` tenant value means "visible to all
   * tenants" (a global record) — the same semantics `ReportTenantScoper` already implements at
   * `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:93-98,110-112`. Defaults
   * to `false`, preserving the bare predicate for every column that is not nullable. */
  nullable?: boolean;
}

/**
 * Method decorator that scopes a READ operation to the caller's tenant list. Before composing the
 * predicate it rejects, with {@link TenantScopeQueryRejectedError}, every caller input (query
 * statement, `constraint`, aggregated `field`) that crosses a relation outside `allowedRelations`,
 * names an unknown field or is malformed — a relation key in `where` compiles to an untenanted
 * `EXISTS`, which `$count` turns into an oracle. Builds a NEW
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
 * @TenantConstraint({
 *   fieldSchema: ContactFieldSchema,
 *   allowedRelations: ['tenant'],
 *   queryStatementIndex: 1,
 * })
 * async main(account, queryStatement, constraint, meta) { }
 *
 * @example
 * // sum/max/min shape: `field` occupies index 0, pushing account/constraint over.
 * @TenantConstraint({
 *   fieldSchema: ContactFieldSchema,
 *   accountIndex: 1,
 *   queryStatementIndex: 2,
 *   constraintIndex: 3,
 *   aggregateFieldIndex: 0,
 * })
 * async main(field, account, queryStatement, constraint) { }
 */
export function TenantConstraint(options: TenantConstraintOptions): MethodDecorator {
  const {
    fieldSchema,
    queryStatementIndex,
    allowedRelations = [],
    aggregateFieldIndex,
    accountIndex = 0,
    constraintIndex = 2,
    targetProperty = 'tenantId',
    isArray = false,
    nullable = false,
  } = options;
  const scope = { schema: fieldSchema, allowedRelations };

  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const account = resolveTenantScopedAccount(args, accountIndex, 'TenantConstraint');

      if (queryStatementIndex !== null) {
        assertTenantScopedStatement(args[queryStatementIndex], scope, 'query');
      }
      assertTenantScopedStatement(args[constraintIndex], scope, 'constraint');
      if (aggregateFieldIndex !== undefined) {
        assertTenantScopedAggregateField(args[aggregateFieldIndex], scope, 'field');
      }

      const scopedPredicate: WhereClause = isArray
        ? { [targetProperty]: { [WHERE_OPERATOR.OVERLAP]: account.dTenants } }
        : { [targetProperty]: { [WHERE_OPERATOR.IN]: account.dTenants } };

      // NULL means "visible to all tenants" (global records) — matches
      // ReportTenantScoper.buildPredicate exactly, for both the scalar and
      // the multi-valued branch. `NULL && ARRAY[...]` / `NULL IN (...)`
      // evaluate to NULL in Postgres, not true, so without this branch a
      // nullable tenant column would silently hide every global row.
      const tenantWhere: WhereClause = nullable
        ? {
            [LOGICAL_OPERATOR.OR]: [
              { [targetProperty]: { [WHERE_OPERATOR.IS_NULL]: true } },
              scopedPredicate,
            ],
          }
        : scopedPredicate;

      const callerConstraint = (args[constraintIndex] as QueryStatement | undefined) ?? {};

      const nextConstraint: QueryStatement = {
        ...callerConstraint,
        where: lodash.isEmpty(callerConstraint.where)
          ? tenantWhere
          : { [LOGICAL_OPERATOR.AND]: [callerConstraint.where, tenantWhere] },
      };

      args[constraintIndex] = nextConstraint;

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
