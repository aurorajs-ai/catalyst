import { isEmpty } from 'lodash';
import {
  LOGICAL_OPERATOR,
  QueryStatement,
  RelationNode,
  RelationsBlock,
  WHERE_OPERATOR,
  WhereClause,
} from '../persistence/query-dsl';
import { resolveTenantScopedAccount } from './tenant-scope-account';
import { TenantScopeMisconfiguredError } from './tenant-scope.errors';

/**
 * Fails closed on a `queryStatementIndex` that does not hold a query statement. Without this the
 * decorator would read no `relations` at that index, conclude the caller requested none, and hand
 * the read on with a DECLARED relation unscoped — a silent leak whose only symptom is the missing
 * predicate. The realistic mistake is copying the option block from a `get`/`find`/`paginate`
 * endpoint onto a find-by-id one, where index 1 carries the `id`.
 *
 * `undefined`/`null` is not a misconfiguration: a caller sending no query statement is ordinary.
 * An array is rejected — a statement is an object, and an array at that index means the same
 * wiring mistake.
 */
function assertQueryStatementArgument(value: unknown, queryStatementIndex: number): void {
  if (value === undefined || value === null) return;
  if (typeof value === 'object' && !Array.isArray(value)) return;

  throw new TenantScopeMisconfiguredError({ decorator: 'TenantConstraint', queryStatementIndex });
}

/**
 * Declares ONE relation of the aggregate whose rows carry a tenant column. It states WHICH column
 * scopes the relation — never that the relation should be loaded: the caller alone decides the
 * response shape (see {@link TenantConstraintOptions.tenantRelations}).
 */
export interface TenantConstraintRelation {
  /** Relation key, exactly as the caller names it inside a `relations` block. */
  relation: string;
  /** The RELATION's own tenant column name — not the root aggregate's. */
  targetProperty?: string;
  /** `true` when the relation's tenant column holds a SET of tenants (`overlap`). */
  isArray?: boolean;
  /** `true` when the relation's tenant column is nullable (`NULL` = visible to all tenants). */
  nullable?: boolean;
}

export interface TenantConstraintOptions {
  /** Positional index of the {@link TenantScopedAccount} argument. Default matches
   * `main(account, queryStatement, constraint, meta)`. */
  accountIndex?: number;
  /** Positional index of the caller-supplied `queryStatement` argument. Relevant ONLY together with
   * {@link tenantRelations}: a caller normally declares its relations there, not in the constraint.
   * Left undeclared for a signature that carries no query statement (the find-by-id shape), where
   * the constraint is the caller's only channel. */
  queryStatementIndex?: number;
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
  /** Relations of the aggregate whose rows carry a tenant column. OPTIONAL: an endpoint that
   * declares none behaves exactly as it did before this option existed. A declared relation is
   * scoped only when the caller actually requested it; an undeclared one is left untouched. */
  tenantRelations?: TenantConstraintRelation[];
}

/**
 * The predicate shapes a tenant column takes, shared by the root table and by every declared
 * relation: membership for a scalar column, overlap for a multi-valued one, both optionally widened
 * by the NULL-is-global branch.
 *
 * NULL means "visible to all tenants" (global records) — matches `ReportTenantScoper.buildPredicate`
 * exactly, for both the scalar and the multi-valued branch. `NULL && ARRAY[...]` / `NULL IN (...)`
 * evaluate to NULL in Postgres, not true, so without this branch a nullable tenant column would
 * silently hide every global row.
 */
function buildTenantWhere(
  targetProperty: string,
  isArray: boolean,
  nullable: boolean,
  dTenants: string[],
): WhereClause {
  const scopedPredicate: WhereClause = isArray
    ? { [targetProperty]: { [WHERE_OPERATOR.OVERLAP]: dTenants } }
    : { [targetProperty]: { [WHERE_OPERATOR.IN]: dTenants } };

  if (!nullable) return scopedPredicate;

  return {
    [LOGICAL_OPERATOR.OR]: [
      { [targetProperty]: { [WHERE_OPERATOR.IS_NULL]: true } },
      scopedPredicate,
    ],
  };
}

/** `true` (load the relation with no shaping) and a node object are the two forms a request takes. */
function readRelationWhere(node: true | RelationNode | undefined): WhereClause | undefined {
  if (node === undefined || node === true || isEmpty(node.where)) return undefined;
  return node.where;
}

function withoutRelationWhere(node: RelationNode): RelationNode {
  const remainder: RelationNode = { ...node };
  delete remainder.where;
  return remainder;
}

/** What {@link scopeDeclaredRelations} resolved; an absent block means "leave that side alone". */
interface ScopedRelations {
  constraintRelations?: RelationsBlock;
  queryStatementRelations?: RelationsBlock;
}

/**
 * Applies the tenant predicate to every DECLARED relation the caller actually REQUESTED, building
 * the conjunction by hand for the same reason the root `where` does (design D5).
 *
 * A caller declares its relations in the query statement, the constraint, or both, and the two are
 * combined downstream by a deep merge that combines arrays BY INDEX — a caller `and`/`or` inside a
 * relation node would be spliced element-wise with the server's and produce a predicate neither side
 * wrote. The caller's relation filters are therefore ABSORBED into the conjunction written to the
 * constraint and REMOVED from the query statement, so nothing is left for that merge to recombine.
 */
function scopeDeclaredRelations(params: {
  declarations: TenantConstraintRelation[];
  dTenants: string[];
  queryStatement: QueryStatement | undefined;
  constraint: QueryStatement;
}): ScopedRelations {
  const callerQueryRelations = params.queryStatement?.relations;
  const callerConstraintRelations = params.constraint.relations;

  const scopedNodes: RelationsBlock = {};
  const absorbedNodes: RelationsBlock = {};

  for (const declaration of params.declarations) {
    const queryNode = callerQueryRelations?.[declaration.relation];
    const constraintNode = callerConstraintRelations?.[declaration.relation];

    // The caller decides the response shape: a declared relation nobody asked for is never added.
    if (queryNode === undefined && constraintNode === undefined) continue;

    const queryWhere = readRelationWhere(queryNode);
    const callerWheres = [queryWhere, readRelationWhere(constraintNode)].filter(
      (where): where is WhereClause => where !== undefined,
    );

    const tenantWhere = buildTenantWhere(
      declaration.targetProperty ?? 'tenantId',
      declaration.isArray ?? false,
      declaration.nullable ?? false,
      params.dTenants,
    );

    const baseNode: RelationNode =
      constraintNode === undefined || constraintNode === true ? {} : constraintNode;

    scopedNodes[declaration.relation] = {
      ...baseNode,
      where:
        callerWheres.length === 0
          ? tenantWhere
          : { [LOGICAL_OPERATOR.AND]: [...callerWheres, tenantWhere] },
    };

    if (queryNode !== undefined && queryNode !== true && queryWhere !== undefined) {
      absorbedNodes[declaration.relation] = withoutRelationWhere(queryNode);
    }
  }

  return {
    constraintRelations: isEmpty(scopedNodes)
      ? undefined
      : { ...callerConstraintRelations, ...scopedNodes },
    queryStatementRelations: isEmpty(absorbedNodes)
      ? undefined
      : { ...callerQueryRelations, ...absorbedNodes },
  };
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
 *
 * @example
 * // Scoping an eager-loaded relation too. `contacts` is scoped only when the caller requests it.
 * @TenantConstraint({
 *   queryStatementIndex: 1,
 *   tenantRelations: [{ relation: 'contacts', targetProperty: 'tenantId' }],
 * })
 * async main(account, queryStatement, constraint, meta) { }
 */
export function TenantConstraint(options?: TenantConstraintOptions): MethodDecorator {
  const {
    accountIndex = 0,
    queryStatementIndex,
    constraintIndex = 2,
    targetProperty = 'tenantId',
    isArray = false,
    nullable = false,
    tenantRelations = [],
  } = options ?? {};

  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const account = resolveTenantScopedAccount(args, accountIndex, 'TenantConstraint');

      const tenantWhere = buildTenantWhere(targetProperty, isArray, nullable, account.dTenants);
      const callerConstraint = (args[constraintIndex] as QueryStatement | undefined) ?? {};

      const nextConstraint: QueryStatement = {
        ...callerConstraint,
        where: isEmpty(callerConstraint.where)
          ? tenantWhere
          : { [LOGICAL_OPERATOR.AND]: [callerConstraint.where, tenantWhere] },
      };

      if (tenantRelations.length > 0) {
        if (queryStatementIndex !== undefined) {
          assertQueryStatementArgument(args[queryStatementIndex], queryStatementIndex);
        }

        const callerQueryStatement =
          queryStatementIndex === undefined
            ? undefined
            : (args[queryStatementIndex] as QueryStatement | undefined);

        const scoped = scopeDeclaredRelations({
          declarations: tenantRelations,
          dTenants: account.dTenants,
          queryStatement: callerQueryStatement,
          constraint: callerConstraint,
        });

        if (scoped.constraintRelations !== undefined) {
          nextConstraint.relations = scoped.constraintRelations;
        }

        if (
          scoped.queryStatementRelations !== undefined &&
          queryStatementIndex !== undefined &&
          callerQueryStatement !== undefined
        ) {
          args[queryStatementIndex] = {
            ...callerQueryStatement,
            relations: scoped.queryStatementRelations,
          };
        }
      }

      args[constraintIndex] = nextConstraint;

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
