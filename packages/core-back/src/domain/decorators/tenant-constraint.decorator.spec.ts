import { LOGICAL_OPERATOR, QueryStatement, WHERE_OPERATOR } from '../persistence/query-dsl';
import { TenantConstraint } from './tenant-constraint.decorator';
import { TenantScopeMisconfiguredError } from './tenant-scope.errors';

/**
 * Every case asserts the STATEMENT handed to the wrapped method (via `handlerSpy`), never that a
 * mock was merely called — per design D9's test-quality bar. Case (c) is the one that would have
 * caught the legacy `_.merge`-by-index bug (design D3): the caller's disjunction must survive as
 * ONE whole operand of the AND, never distributed element-wise.
 */
describe('TenantConstraint', () => {
  const dTenants = ['T1', 'T2'];

  class ScalarTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantConstraint()
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ targetProperty: 'tenantIds', isArray: true })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class NonDefaultIndicesTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    // The `sum`/`max`/`min` shape: `field` occupies index 0, pushing account/constraint over.
    @TenantConstraint({ accountIndex: 1, constraintIndex: 3 })
    main(field: unknown, account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(field, account, queryStatement, constraint);
    }
  }

  class ScalarNullableTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ nullable: true })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayNullableTarget {
    handlerSpy = jest.fn((..._args: unknown[]) => undefined);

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

  /**
   * Tenant-scoped relations. A relation carries the tenant predicate only when the endpoint DECLARES
   * it AND the caller REQUESTED it, and the conjunction is built here rather than delegated to
   * `DrizzleCriteria.mergeQueryConstraintStatement`: that deep merge combines arrays BY INDEX, so a
   * caller `and`/`or` inside a relation node would be spliced element-wise with the server's and
   * produce a predicate neither side wrote. The caller's own relation filter is therefore ABSORBED
   * out of the query statement into the conjunction the decorator writes into the constraint — left
   * in both places, the merge would recombine it.
   */
  describe('tenant-scoped relations', () => {
    const tenantRelations = [{ relation: 'contacts', targetProperty: 'tenantId' }];
    const scopedContacts = { tenantId: { [WHERE_OPERATOR.IN]: dTenants } };

    class RelationTarget {
      handlerSpy = jest.fn((..._args: unknown[]) => undefined);

      @TenantConstraint({
        accountIndex: 0,
        queryStatementIndex: 1,
        constraintIndex: 2,
        targetProperty: 'tenantId',
        tenantRelations,
      })
      main(
        account: unknown,
        queryStatement: unknown,
        constraint: unknown,
        meta?: unknown,
      ): unknown {
        return this.handlerSpy(account, queryStatement, constraint, meta);
      }
    }

    // The find-by-id shape: `id` occupies index 1, so there is NO query statement argument at all
    // and the caller can only declare its relations inside the constraint.
    class RelationByIdTarget {
      handlerSpy = jest.fn((..._args: unknown[]) => undefined);

      @TenantConstraint({
        accountIndex: 0,
        constraintIndex: 2,
        targetProperty: 'tenantId',
        tenantRelations,
      })
      main(account: unknown, id: string, constraint: unknown, meta?: unknown): unknown {
        return this.handlerSpy(account, id, constraint, meta);
      }
    }

    class RelationArrayNullableTarget {
      handlerSpy = jest.fn((..._args: unknown[]) => undefined);

      @TenantConstraint({
        accountIndex: 0,
        queryStatementIndex: 1,
        constraintIndex: 2,
        tenantRelations: [
          { relation: 'contacts', targetProperty: 'tenantIds', isArray: true, nullable: true },
        ],
      })
      main(
        account: unknown,
        queryStatement: unknown,
        constraint: unknown,
        meta?: unknown,
      ): unknown {
        return this.handlerSpy(account, queryStatement, constraint, meta);
      }
    }

    const callArguments = (target: {
      handlerSpy: jest.Mock;
    }): [QueryStatement | undefined, QueryStatement] => {
      const [, queryStatement, constraint] = target.handlerSpy.mock.calls[0] as [
        unknown,
        QueryStatement | undefined,
        QueryStatement,
      ];
      return [queryStatement, constraint];
    };

    it('(a) a declared relation the caller requested carries the tenant predicate', () => {
      const target = new RelationTarget();
      const account = { dTenants };

      target.main(account, { relations: { contacts: true } }, undefined, undefined);

      const [actualQueryStatement, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({ contacts: { where: scopedContacts } });
      expect(actualQueryStatement?.relations).toEqual({ contacts: true });
    });

    it("(b) the caller's own relation filter is combined under a conjunction, never replaced", () => {
      const target = new RelationTarget();
      const account = { dTenants };
      const callerRelationWhere = { isActive: { eq: true } };

      target.main(
        account,
        { relations: { contacts: { where: callerRelationWhere } } },
        undefined,
        undefined,
      );

      const [actualQueryStatement, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({
        contacts: {
          where: { [LOGICAL_OPERATOR.AND]: [callerRelationWhere, scopedContacts] },
        },
      });
      expect(actualQueryStatement?.relations).toEqual({ contacts: {} });
    });

    it('(c) a caller disjunction on the relation survives as ONE operand of the conjunction', () => {
      const target = new RelationTarget();
      const account = { dTenants };
      const disjunction = {
        [LOGICAL_OPERATOR.OR]: [{ isActive: { eq: true } }, { isActive: { eq: false } }],
      };

      target.main(
        account,
        { relations: { contacts: { where: disjunction } } },
        undefined,
        undefined,
      );

      const [, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({
        contacts: { where: { [LOGICAL_OPERATOR.AND]: [disjunction, scopedContacts] } },
      });
    });

    it('(d) an undeclared relation the caller requested is left untouched', () => {
      const target = new RelationTarget();
      const account = { dTenants };
      const undeclaredWhere = { isActive: { eq: true } };

      target.main(
        account,
        { relations: { contacts: true, paymentCollectionModes: { where: undeclaredWhere } } },
        undefined,
        undefined,
      );

      const [actualQueryStatement, actualConstraint] = callArguments(target);

      expect(actualQueryStatement?.relations).toEqual({
        contacts: true,
        paymentCollectionModes: { where: undeclaredWhere },
      });
      expect(actualConstraint.relations).toEqual({ contacts: { where: scopedContacts } });
    });

    it('(e) a declared relation the caller did NOT request is never added to the query', () => {
      const target = new RelationTarget();
      const account = { dTenants };

      target.main(account, { relations: { paymentCollectionModes: true } }, {}, undefined);

      const [actualQueryStatement, actualConstraint] = callArguments(target);

      expect(actualConstraint).toEqual({ where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } } });
      expect(actualQueryStatement?.relations).toEqual({ paymentCollectionModes: true });
    });

    it('(f) an empty tenant scope yields a relation predicate matching nothing (fail closed)', () => {
      const target = new RelationTarget();
      const account = { dTenants: [] as string[] };

      target.main(account, { relations: { contacts: true } }, undefined, undefined);

      const [, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({
        contacts: { where: { tenantId: { [WHERE_OPERATOR.IN]: [] } } },
      });
    });

    it('(g) a relation requested through the constraint is scoped even with no query statement argument', () => {
      const target = new RelationByIdTarget();
      const account = { dTenants };
      const callerRelationWhere = { isActive: { eq: true } };

      target.main(
        account,
        'contact-1',
        { relations: { contacts: { where: callerRelationWhere } } },
        undefined,
      );

      const [, , actualConstraint] = target.handlerSpy.mock.calls[0] as [
        unknown,
        unknown,
        QueryStatement,
      ];

      expect(actualConstraint.relations).toEqual({
        contacts: {
          where: { [LOGICAL_OPERATOR.AND]: [callerRelationWhere, scopedContacts] },
        },
      });
    });

    it('(h) filters supplied on BOTH sides survive as separate operands of one conjunction', () => {
      const target = new RelationTarget();
      const account = { dTenants };
      const queryRelationWhere = { [LOGICAL_OPERATOR.OR]: [{ isActive: { eq: true } }] };
      const constraintRelationWhere = { [LOGICAL_OPERATOR.OR]: [{ isPrincipal: { eq: true } }] };

      target.main(
        account,
        { relations: { contacts: { where: queryRelationWhere } } },
        { relations: { contacts: { where: constraintRelationWhere } } },
        undefined,
      );

      const [actualQueryStatement, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({
        contacts: {
          where: {
            [LOGICAL_OPERATOR.AND]: [queryRelationWhere, constraintRelationWhere, scopedContacts],
          },
        },
      });
      expect(actualQueryStatement?.relations).toEqual({ contacts: {} });
    });

    it('(i) a multi-valued, nullable relation column reuses the overlap + NULL-is-global shapes', () => {
      const target = new RelationArrayNullableTarget();
      const account = { dTenants };

      target.main(account, { relations: { contacts: true } }, undefined, undefined);

      const [, actualConstraint] = callArguments(target);

      expect(actualConstraint.relations).toEqual({
        contacts: {
          where: {
            [LOGICAL_OPERATOR.OR]: [
              { tenantIds: { isNull: true } },
              { tenantIds: { [WHERE_OPERATOR.OVERLAP]: dTenants } },
            ],
          },
        },
      });
    });

    it('(j) the objects the caller passed in are NOT mutated', () => {
      const target = new RelationTarget();
      const account = { dTenants };
      const callerQueryStatement: QueryStatement = {
        relations: { contacts: { where: { isActive: { eq: true } }, limit: 10 } },
      };
      const callerConstraint: QueryStatement = { relations: { contacts: true } };
      const queryStatementSnapshot = JSON.parse(JSON.stringify(callerQueryStatement));
      const constraintSnapshot = JSON.parse(JSON.stringify(callerConstraint));

      target.main(account, callerQueryStatement, callerConstraint, undefined);

      expect(callerQueryStatement).toEqual(queryStatementSnapshot);
      expect(callerConstraint).toEqual(constraintSnapshot);

      const [actualQueryStatement, actualConstraint] = callArguments(target);
      expect(actualQueryStatement).not.toBe(callerQueryStatement);
      expect(actualConstraint).not.toBe(callerConstraint);
      // `limit` is the caller's shaping of the loaded children — only `where` is absorbed.
      expect(actualQueryStatement?.relations).toEqual({ contacts: { limit: 10 } });
    });

    /**
     * A `queryStatementIndex` pointing at an argument that is not a query statement is the one
     * misconfiguration that would fail OPEN: the decorator would read no `relations` there, conclude
     * the caller requested nothing, and hand the read on with a declared relation unscoped. The
     * find-by-id shape below is the realistic mistake — `id` sits at index 1, exactly where the
     * other three reads carry their query statement.
     */
    class MisdeclaredQueryStatementIndexTarget {
      handlerSpy = jest.fn((..._args: unknown[]) => undefined);

      @TenantConstraint({
        accountIndex: 0,
        queryStatementIndex: 1,
        constraintIndex: 2,
        targetProperty: 'tenantId',
        tenantRelations,
      })
      main(account: unknown, id: string, constraint: unknown, meta?: unknown): unknown {
        return this.handlerSpy(account, id, constraint, meta);
      }
    }

    it('(k) a queryStatementIndex holding something other than a query statement throws, and the wrapped method is NEVER invoked', () => {
      const target = new MisdeclaredQueryStatementIndexTarget();
      const account = { dTenants };

      expect(() =>
        target.main(account, 'contact-1', { relations: { contacts: true } }, undefined),
      ).toThrow(TenantScopeMisconfiguredError);
      expect(target.handlerSpy).not.toHaveBeenCalled();
    });

    it('(l) a caller that simply sends no query statement is NOT a misconfiguration — the read runs, scoped', () => {
      const target = new RelationTarget();
      const account = { dTenants };

      target.main(account, undefined, undefined, undefined);

      const [, actualConstraint] = callArguments(target);
      expect(actualConstraint).toEqual({ where: { tenantId: { [WHERE_OPERATOR.IN]: dTenants } } });
    });
  });
});
