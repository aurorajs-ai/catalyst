import type { FieldSchema } from '../../modules/type-handlers/shared/type-handler.types.js';
import {
  DEFAULT_MAX_DEPTH,
  LOGICAL_OPERATOR,
  QueryStatement,
  WHERE_OPERATOR,
} from '../persistence/query-dsl/index.js';
import { TenantConstraint } from './tenant-constraint.decorator.js';
import {
  TenantScopeMisconfiguredError,
  TenantScopeQueryRejectedError,
} from './tenant-scope.errors.js';

const LEGAL_ENTITY_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'uuid' },
  { name: 'name', type: 'varchar' },
];

const BUSINESS_PARTNER_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'uuid' },
  { name: 'tin', type: 'varchar' },
  {
    name: 'legalEntities',
    type: 'relation',
    cardinality: 'many',
    target: () => LEGAL_ENTITY_SCHEMA,
  },
  {
    name: 'partnerPaymentMethods',
    type: 'relation',
    cardinality: 'many',
    target: () => LEGAL_ENTITY_SCHEMA,
  },
];

const TENANT_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'uuid' },
  { name: 'name', type: 'varchar' },
];

const ACCOUNT_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'uuid' },
  { name: 'email', type: 'varchar' },
];

/** The aggregate under test: three declared-traversable relations and one that is not. */
const FIELD_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'uuid' },
  { name: 'name', type: 'varchar' },
  { name: 'salary', type: 'int' },
  { name: 'rowId', type: 'bigint', readOnly: true },
  { name: 'tenant', type: 'relation', cardinality: 'one', target: () => TENANT_SCHEMA },
  {
    name: 'businessPartner',
    type: 'relation',
    cardinality: 'one',
    target: () => BUSINESS_PARTNER_SCHEMA,
  },
  { name: 'account', type: 'relation', cardinality: 'one', target: () => ACCOUNT_SCHEMA },
  { name: 'legalEntity', type: 'relation', cardinality: 'one', target: () => LEGAL_ENTITY_SCHEMA },
];

const ALLOWED_RELATIONS = ['tenant', 'businessPartner', 'account'];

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

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      allowedRelations: ALLOWED_RELATIONS,
      queryStatementIndex: 1,
    })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      queryStatementIndex: 1,
      targetProperty: 'tenantIds',
      isArray: true,
    })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class NonDefaultIndicesTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    // The `sum`/`max`/`min` shape: `field` occupies index 0, pushing account/constraint over.
    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      accountIndex: 1,
      constraintIndex: 3,
      queryStatementIndex: 2,
      aggregateFieldIndex: 0,
    })
    main(field: unknown, account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(field, account, queryStatement, constraint);
    }
  }

  class ScalarNullableTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ fieldSchema: FIELD_SCHEMA, queryStatementIndex: 1, nullable: true })
    main(account: unknown, queryStatement: unknown, constraint: unknown, meta?: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint, meta);
    }
  }

  class ArrayNullableTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      queryStatementIndex: 1,
      isArray: true,
      nullable: true,
      targetProperty: 'tenantIds',
    })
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
      relations: { tenant: true },
      order: [{ field: 'name', dir: 'asc' as const }],
      limit: 10,
      offset: 5,
    };

    target.main(account, {}, callerConstraint, undefined);

    expect(target.handlerSpy).toHaveBeenCalledWith(
      account,
      {},
      {
        relations: { tenant: true },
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

/**
 * The relation contract (scope-tenant-constraint-relations, D2/D3): every rejection asserts the
 * wrapped method was NEVER invoked and the 400 body, so deleting the check makes the case fail.
 */
describe('TenantConstraint — relation contract', () => {
  const account = { dTenants: ['T1'] };

  class ReadTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      allowedRelations: ALLOWED_RELATIONS,
      queryStatementIndex: 1,
    })
    main(account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint);
    }
  }

  class NothingDeclaredTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({ fieldSchema: FIELD_SCHEMA, queryStatementIndex: 1 })
    main(account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(account, queryStatement, constraint);
    }
  }

  // The find-by-id shape: `id` at index 1, no query statement argument at all.
  class NoQueryTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      allowedRelations: ALLOWED_RELATIONS,
      queryStatementIndex: null,
    })
    main(account: unknown, id: unknown, constraint: unknown): unknown {
      return this.handlerSpy(account, id, constraint);
    }
  }

  // The bulk-update shape: the query statement sits at index 2, after the payload.
  class UpdateTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      allowedRelations: ALLOWED_RELATIONS,
      queryStatementIndex: 2,
      constraintIndex: 3,
    })
    main(
      account: unknown,
      payload: unknown,
      queryStatement: unknown,
      constraint: unknown,
    ): unknown {
      return this.handlerSpy(account, payload, queryStatement, constraint);
    }
  }

  // The sum/max/min shape: the aggregated `field` leads the signature.
  class AggregateTarget {
    handlerSpy = vi.fn((..._args: unknown[]) => undefined);

    @TenantConstraint({
      fieldSchema: FIELD_SCHEMA,
      allowedRelations: ALLOWED_RELATIONS,
      accountIndex: 1,
      queryStatementIndex: 2,
      constraintIndex: 3,
      aggregateFieldIndex: 0,
    })
    main(field: unknown, account: unknown, queryStatement: unknown, constraint: unknown): unknown {
      return this.handlerSpy(field, account, queryStatement, constraint);
    }
  }

  function expectRejected(
    invoke: () => unknown,
    handlerSpy: ReturnType<typeof vi.fn>,
    path: string,
  ): void {
    let thrown: unknown;
    try {
      invoke();
    } catch (error) {
      thrown = error;
    }

    if (!(thrown instanceof TenantScopeQueryRejectedError)) {
      throw new Error(`expected TenantScopeQueryRejectedError, got ${String(thrown)}`);
    }
    expect(thrown.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'Errors.TenantScopeQueryRejected',
      params: { path },
    });
    expect(handlerSpy).not.toHaveBeenCalled();
  }

  // Sends the same input as the query statement and as the client constraint (surface (e)).
  function rejectsInQueryAndConstraint(statement: unknown, path: string): void {
    const queryTarget = new ReadTarget();
    expectRejected(
      () => queryTarget.main(account, statement, {}),
      queryTarget.handlerSpy,
      `query.${path}`,
    );

    const constraintTarget = new ReadTarget();
    expectRejected(
      () => constraintTarget.main(account, {}, statement),
      constraintTarget.handlerSpy,
      `constraint.${path}`,
    );
  }

  describe('(a) a relation key in where', () => {
    it('rejects an undeclared relation key', () => {
      rejectsInQueryAndConstraint(
        { where: { legalEntity: { name: { eq: 'x' } } } },
        'where.legalEntity',
      );
    });

    it.each([
      [
        'and',
        { and: [{ name: { eq: 'a' } }, { legalEntity: { name: { eq: 'x' } } }] },
        'where.and[1].legalEntity',
      ],
      ['or', { or: [{ legalEntity: { name: { eq: 'x' } } }] }, 'where.or[0].legalEntity'],
      ['not', { not: { legalEntity: { name: { eq: 'x' } } } }, 'where.not.legalEntity'],
    ])('rejects an undeclared relation key nested under %s', (_operator, where, path) => {
      rejectsInQueryAndConstraint({ where }, path);
    });

    it('rejects an undeclared relation key whose value is leaf-shaped', () => {
      rejectsInQueryAndConstraint({ where: { legalEntity: { eq: 'x' } } }, 'where.legalEntity');
    });

    it('rejects a second hop through a declared relation', () => {
      rejectsInQueryAndConstraint(
        { where: { businessPartner: { partnerPaymentMethods: { name: { iLike: 'ES12%' } } } } },
        'where.businessPartner.partnerPaymentMethods',
      );
    });

    it('rejects the whole statement when an allowed filter sits beside an undeclared relation', () => {
      rejectsInQueryAndConstraint(
        { where: { name: { eq: 'a' }, legalEntity: { name: { eq: 'x' } } } },
        'where.legalEntity',
      );
    });

    it('rejects a declared relation when the aggregate declares none', () => {
      const target = new NothingDeclaredTarget();

      expectRejected(
        () => target.main(account, { where: { tenant: { name: { eq: 'x' } } } }, {}),
        target.handlerSpy,
        'query.where.tenant',
      );
    });
  });

  describe('(b) the relations block', () => {
    it('rejects an undeclared relation entry', () => {
      rejectsInQueryAndConstraint({ relations: { legalEntity: true } }, 'relations.legalEntity');
    });

    it('rejects a relation key inside a declared relation node where', () => {
      rejectsInQueryAndConstraint(
        { relations: { businessPartner: { where: { legalEntities: { name: { eq: 'x' } } } } } },
        'relations.businessPartner.where.legalEntities',
      );
    });

    it('rejects a nested relations entry under a declared relation', () => {
      rejectsInQueryAndConstraint(
        { relations: { businessPartner: { relations: { partnerPaymentMethods: true } } } },
        'relations.businessPartner.relations',
      );
    });

    it('rejects an unknown key inside a relation node', () => {
      rejectsInQueryAndConstraint(
        { relations: { businessPartner: { include: true } } },
        'relations.businessPartner.include',
      );
    });

    it('rejects a dotted order field inside a relation node', () => {
      rejectsInQueryAndConstraint(
        {
          relations: {
            businessPartner: { order: [{ field: 'legalEntities.name', dir: 'asc' }] },
          },
        },
        'relations.businessPartner.order[0].field',
      );
    });
  });

  describe('(c) a dotted order path', () => {
    it('rejects a path through an undeclared relation', () => {
      rejectsInQueryAndConstraint(
        { order: [{ field: 'legalEntity.name', dir: 'asc' }] },
        'order[0].field',
      );
    });

    it('rejects a second hop through a declared relation', () => {
      rejectsInQueryAndConstraint(
        { order: [{ field: 'businessPartner.legalEntities.name', dir: 'asc' }] },
        'order[0].field',
      );
    });

    it('rejects a bare relation name as an order field', () => {
      rejectsInQueryAndConstraint(
        { order: [{ field: 'businessPartner', dir: 'asc' }] },
        'order[0].field',
      );
    });
  });

  describe('(d) the aggregation block', () => {
    it('rejects a dotted aggregation field through an undeclared relation', () => {
      rejectsInQueryAndConstraint(
        { aggregation: { fields: [{ fn: 'max', field: 'legalEntity.name' }] } },
        'aggregation.fields[0].field',
      );
    });

    it('rejects a dotted groupBy entry through an undeclared relation', () => {
      rejectsInQueryAndConstraint(
        { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['legalEntity.name'] } },
        'aggregation.groupBy[0]',
      );
    });
  });

  describe('(f) the aggregated field argument', () => {
    it('rejects a dotted field through an undeclared relation', () => {
      const target = new AggregateTarget();

      expectRejected(
        () => target.main('legalEntity.name', account, {}, {}),
        target.handlerSpy,
        'field',
      );
    });

    it('rejects a field argument that is not a string', () => {
      const target = new AggregateTarget();

      expectRejected(
        () => target.main({ nested: true }, account, {}, {}),
        target.handlerSpy,
        'field',
      );
    });

    it('accepts an own scalar and a declared relation column', () => {
      const target = new AggregateTarget();

      target.main('salary', account, {}, {});
      target.main('businessPartner.tin', account, {}, {});

      expect(target.handlerSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('an unknown field name (no declared field of that name)', () => {
    it('rejects an unknown order field', () => {
      rejectsInQueryAndConstraint({ order: [{ field: 'nope', dir: 'asc' }] }, 'order[0].field');
    });

    it('rejects an unknown aggregation field', () => {
      rejectsInQueryAndConstraint(
        { aggregation: { fields: [{ fn: 'max', field: 'nope' }] } },
        'aggregation.fields[0].field',
      );
    });

    it('rejects an unknown groupBy entry', () => {
      rejectsInQueryAndConstraint(
        { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['nope'] } },
        'aggregation.groupBy[0]',
      );
    });

    it('rejects an unknown aggregated field argument', () => {
      const target = new AggregateTarget();

      expectRejected(() => target.main('nope', account, {}, {}), target.handlerSpy, 'field');
    });
  });

  describe('statement shape', () => {
    it('rejects an unknown key (a field of no declared name)', () => {
      rejectsInQueryAndConstraint({ where: { nope: { eq: 1 } } }, 'where.nope');
    });

    it.each([
      ['a string', 'x'],
      ['an array', []],
      ['a number', 7],
    ])('rejects a statement that is %s', (_label, statement) => {
      const target = new ReadTarget();

      expectRejected(() => target.main(account, statement, {}), target.handlerSpy, 'query');
    });

    it('rejects an unknown top-level key', () => {
      rejectsInQueryAndConstraint({ include: ['legalEntity'] }, 'include');
    });

    it('rejects an order that is not an array', () => {
      rejectsInQueryAndConstraint({ order: { field: 'name' } }, 'order');
    });

    it('rejects an and that is not an array and a not that is not an object', () => {
      rejectsInQueryAndConstraint({ where: { and: { name: { eq: 'a' } } } }, 'where.and');
      rejectsInQueryAndConstraint({ where: { not: [{ name: { eq: 'a' } }] } }, 'where.not');
    });

    it('rejects a logical nesting deeper than DEFAULT_MAX_DEPTH', () => {
      let where: Record<string, unknown> = { name: { eq: 'a' } };
      for (let level = 0; level <= DEFAULT_MAX_DEPTH + 1; level += 1) {
        where = { not: where };
      }

      rejectsInQueryAndConstraint({ where }, `where${'.not'.repeat(DEFAULT_MAX_DEPTH + 1)}`);
    });

    it('accepts a logical nesting exactly at DEFAULT_MAX_DEPTH', () => {
      let where: Record<string, unknown> = { name: { eq: 'a' } };
      for (let level = 0; level < DEFAULT_MAX_DEPTH; level += 1) {
        where = { not: where };
      }
      const target = new ReadTarget();

      target.main(account, { where }, {});

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('statement positions', () => {
    it('checks the constraint even when the signature has no query statement argument', () => {
      const target = new NoQueryTarget();

      expectRejected(
        () => target.main(account, 'the-id', { where: { legalEntity: { name: { eq: 'x' } } } }),
        target.handlerSpy,
        'constraint.where.legalEntity',
      );
    });

    it('does not inspect the argument at index 1 when queryStatementIndex is null', () => {
      const target = new NoQueryTarget();

      target.main(account, 'the-id', {});

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
    });

    it('honors a query statement at index 2 (bulk update)', () => {
      const target = new UpdateTarget();

      expectRejected(
        () =>
          target.main(
            account,
            { name: 'x' },
            { where: { legalEntity: { name: { eq: 'x' } } } },
            {},
          ),
        target.handlerSpy,
        'query.where.legalEntity',
      );
    });

    it('honors the query statement at index 2 of the sum/max/min shape', () => {
      const target = new AggregateTarget();

      expectRejected(
        () => target.main('salary', account, { relations: { legalEntity: true } }, {}),
        target.handlerSpy,
        'query.relations.legalEntity',
      );
    });
  });

  describe('allowed shapes', () => {
    it('accepts absent statements and constraints', () => {
      const target = new ReadTarget();

      target.main(account, undefined, null);

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
      expect(target.handlerSpy.mock.calls[0]?.[2]).toEqual({
        where: { tenantId: { [WHERE_OPERATOR.IN]: account.dTenants } },
      });
    });

    it('accepts own scalars in where, order and aggregation', () => {
      const target = new ReadTarget();

      target.main(
        account,
        {
          where: { name: { iLike: '%a%' }, rowId: { gt: 1 } },
          order: [{ field: 'rowId', dir: 'desc' }],
          aggregation: { fields: [{ fn: 'max', field: 'salary' }], groupBy: ['name'] },
          limit: 10,
          offset: 0,
        },
        {},
      );

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
    });

    it('accepts the admin partner-contact shape and still composes the tenant AND', () => {
      const target = new ReadTarget();
      const callerWhere = {
        or: [
          { tenant: { name: { iLike: '%a%' } } },
          { account: { email: { iLike: '%a%' } } },
          { businessPartner: { tin: { iLike: '%a%' } } },
        ],
      };

      target.main(
        account,
        {
          relations: { tenant: true, businessPartner: true, account: true },
          order: [
            { field: 'businessPartner.tin', dir: 'asc' },
            { field: 'tenant.name', dir: 'asc' },
            { field: 'account.email', dir: 'asc' },
            { field: 'rowId', dir: 'desc' },
          ],
        },
        { where: callerWhere },
      );

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
      expect(target.handlerSpy.mock.calls[0]?.[2]).toEqual({
        where: {
          [LOGICAL_OPERATOR.AND]: [
            callerWhere,
            { tenantId: { [WHERE_OPERATOR.IN]: account.dTenants } },
          ],
        },
      });
    });

    it('accepts a declared relation node shaped with where, order, limit and offset', () => {
      const target = new ReadTarget();

      target.main(
        account,
        {
          relations: {
            businessPartner: {
              where: { tin: { iLike: '%B%' } },
              order: [{ field: 'tin', dir: 'asc' }],
              limit: 5,
              offset: 0,
            },
          },
        },
        {},
      );

      expect(target.handlerSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('a missing principal still throws the misconfiguration error before classification', () => {
    const target = new ReadTarget();

    expect(() => target.main(undefined, { where: { legalEntity: { eq: 'x' } } }, {})).toThrow(
      TenantScopeMisconfiguredError,
    );
    expect(target.handlerSpy).not.toHaveBeenCalled();
  });
});
