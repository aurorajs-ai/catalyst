import {
  LOGICAL_OPERATOR,
  QueryStatement,
  WHERE_OPERATOR,
} from '../persistence/query-dsl/index.js';
import { TenantConstraint } from './tenant-constraint.decorator.js';

/**
 * Every case asserts the STATEMENT handed to the wrapped method (via `handlerSpy`), never that a
 * mock was merely called — per design D9's test-quality bar. Case (c) is the one that would have
 * caught the legacy `_.merge`-by-index bug (design D3): the caller's disjunction must survive as
 * ONE whole operand of the AND, never distributed element-wise.
 */
describe('TenantConstraint', () => {
  const dTenants = ['T1', 'T2'];

  class ScalarTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint()
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ targetProperty: 'tenantIds', isArray: true })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class NonDefaultIndicesTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    // The `sum`/`max`/`min` shape: `field` occupies index 0, pushing account/constraint over.
    @TenantConstraint({ accountIndex: 1, constraintIndex: 3 })
    main(field: unknown, account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(field, account, queryStatement, constraint);
    }
  }

  class ScalarNullableTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ nullable: true })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayNullableTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ isArray: true, nullable: true, targetProperty: 'tenantIds' })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  it('(a) scalar column with an empty caller constraint becomes { where: { <prop>: { in: dTenants } } }', () => {
    const target = new ScalarTarget();
    const account = { dTenants };

    target.main(account, {}, {}, { timezone: 'UTC' });

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      { where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } } },
      { timezone: 'UTC' },
    );
  });

  it('(b) scalar column with a caller where combines it as one AND operand, not the whole result', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const callerWhere = { name: { [WHERE_OPERATOR.I_LIKE]: '%acme%' } };

    target.main(account, {}, { where: callerWhere }, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      {
        where: {
          [LOGICAL_OPERATOR.AND]: [callerWhere, { tenantId: { [WHERE_OPERATOR.IN]: dTenants } }],
        },
      },
      undefined,
    );
  });

  it('(c) a caller disjunction is placed WHOLE inside the AND — the exact legacy _.merge-by-index bug', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const disjunction = {
      [LOGICAL_OPERATOR.OR]: [{ name: { eq: 'A' } }, { name: { eq: 'B' } }, { name: { eq: 'C' } }],
    };

    target.main(account, {}, { where: disjunction }, undefined);

    const [, , actualConstraint] = target.handlerSpy.mock.calls[0] as [
      unknown,
      unknown,
      QueryStatement,
    ];

    // The whole disjunction is ONE operand — none of its operands gained the tenant predicate,
    // and it was not distributed element-wise the way `_.merge` would have done.
    expect(actualConstraint.where).toEqual({
      [LOGICAL_OPERATOR.AND]: [disjunction, { tenantId: { [WHERE_OPERATOR.IN]: dTenants } }],
    });
  });

  it('(d) multi-valued column emits { <prop>: { overlap: dTenants } }', () => {
    const target = new ArrayTarget();
    const account = { dTenants };

    target.main(account, {}, {}, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      { where: { tenantIds: { [WHERE_OPERATOR.OVERLAP]: dTenants } } },
      undefined,
    );
  });

  it("(e) the caller's relations / order / limit / offset survive unchanged", () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const callerConstraint = {
      relations: { role: true },
      order: [{ field: 'name', dir: 'asc' as const }],
      limit: 10,
      offset: 5,
    };

    target.main(account, {}, callerConstraint, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      {
        relations: { role: true },
        order: [{ field: 'name', dir: 'asc' }],
        limit: 10,
        offset: 5,
        where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } },
      },
      undefined,
    );
  });

  it('(f) the object the caller passed in is NOT mutated', () => {
    const target = new ScalarTarget();
    const account = { dTenants };
    const callerWhere = { name: { eq: 'acme' } };
    const callerConstraint: QueryStatement = { where: callerWhere };
    const snapshotBeforeCall = JSON.parse(JSON.stringify(callerConstraint));

    target.main(account, {}, callerConstraint, undefined);

    expect(callerConstraint).toEqual(snapshotBeforeCall);
    expect(callerConstraint.where).toBe(callerWhere);

    const [, , actualConstraint] = target.handlerSpy.mock.calls[0] as [
      unknown,
      unknown,
      QueryStatement,
    ];
    expect(actualConstraint).not.toBe(callerConstraint);
  });

  it('(g) no account at the declared accountIndex throws, and the wrapped method is NEVER invoked', () => {
    const target = new ScalarTarget();

    expect(() => target.main(undefined, {}, {}, undefined)).toThrow();
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });

  it('(h) an account with an EMPTY dTenants emits a predicate that matches nothing (fail closed), and the method still runs scoped — never unscoped', () => {
    const target = new ScalarTarget();
    const account = { dTenants: [] as string[] };

    target.main(account, {}, {}, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      { where: { tenantId: { [WHERE_OPERATOR.IN]: [] } } },
      undefined,
    );
  });

  it('(i) non-default indices (accountIndex: 1, constraintIndex: 3 — the sum/max/min shape) are honored', () => {
    const target = new NonDefaultIndicesTarget();
    const account = { dTenants };

    target.main('salary', account, {}, {});

    expect(target.handlerSpy).toHaveBeenCalledWith(
      'salary',
      account,
      {},
      { where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } } },
    );
  });

  /**
   * Nullable tenant column (item B, add-tenant-scope-decorators): NULL means
   * "visible to all tenants" — the SAME semantics `ReportTenantScoper` already
   * implements for both branches at
   * `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:93-98,110-112`.
   * Without the `or`/`isNull` branch, `NULL && ARRAY[...]` (and `NULL IN (...)`)
   * evaluate to NULL in Postgres, not true — every globally-visible row would
   * become invisible to every caller.
   */
  describe('nullable tenant column (item B)', () => {
    it('(a) scalar nullable column emits { or: [{ <prop>: { isNull: true } }, { <prop>: { in: dTenants } }] }', () => {
      const target = new ScalarNullableTarget();
      const account = { dTenants };

      target.main(account, {}, {}, undefined);

      expect(target.handlerSpy).toHaveBeenCalledWith(
        account,
        {},
        {
          where: {
            [LOGICAL_OPERATOR.OR]: [
              { tenantId: { isNull: true } },
              { tenantId: { [WHERE_OPERATOR.IN]: dTenants } },
            ],
          },
        },
        undefined,
      );
    });

    it('(b) multi-valued nullable column emits { or: [{ <prop>: { isNull: true } }, { <prop>: { overlap: dTenants } }] }', () => {
      const target = new ArrayNullableTarget();
      const account = { dTenants };

      target.main(account, {}, {}, undefined);

      expect(target.handlerSpy).toHaveBeenCalledWith(
        account,
        {},
        {
          where: {
            [LOGICAL_OPERATOR.OR]: [
              { tenantIds: { isNull: true } },
              { tenantIds: { [WHERE_OPERATOR.OVERLAP]: dTenants } },
            ],
          },
        },
        undefined,
      );
    });

    it('(c) non-nullable columns keep emitting the bare predicate with NO or wrapper — regression guard', () => {
      const scalarTarget = new ScalarTarget();
      const arrayTarget = new ArrayTarget();
      const account = { dTenants };

      scalarTarget.main(account, {}, {}, undefined);
      arrayTarget.main(account, {}, {}, undefined);

      expect(scalarTarget.handlerSpy).toHaveBeenCalledWith(
        account,
        {},
        { where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } } },
        undefined,
      );
      expect(arrayTarget.handlerSpy).toHaveBeenCalledWith(
        account,
        {},
        { where: { tenantIds: { [WHERE_OPERATOR.OVERLAP]: dTenants } } },
        undefined,
      );
    });

    it('(d) the nullable branch still composes correctly under the outer AND when the caller supplies a where, including the disjunction case', () => {
      const target = new ScalarNullableTarget();
      const account = { dTenants };
      const disjunction = {
        [LOGICAL_OPERATOR.OR]: [{ name: { eq: 'A' } }, { name: { eq: 'B' } }],
      };

      target.main(account, {}, { where: disjunction }, undefined);

      const [, , actualConstraint] = target.handlerSpy.mock.calls[0] as [
        unknown,
        unknown,
        QueryStatement,
      ];

      expect(actualConstraint.where).toEqual({
        [LOGICAL_OPERATOR.AND]: [
          disjunction,
          {
            [LOGICAL_OPERATOR.OR]: [
              { tenantId: { isNull: true } },
              { tenantId: { [WHERE_OPERATOR.IN]: dTenants } },
            ],
          },
        ],
      });
    });
  });
});
