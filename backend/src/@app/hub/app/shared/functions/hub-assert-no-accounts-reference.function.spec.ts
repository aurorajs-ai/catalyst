import {
  DEFAULT_MAX_DEPTH,
  LOGICAL_OPERATOR,
  QueryDslError,
  QueryDslValidator,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { ForbiddenException } from '@nestjs/common';
import { hubAssertNoAccountsReference } from './hub-assert-no-accounts-reference.function.js';

type WhereClause = NonNullable<QueryStatement['where']>;

/**
 * Coverage rows of design D2 (`close-hub-accounts-query-oracle`): every client reference to the
 * `accounts` relation of HubApp is rejected with a 403 that names the referenced path.
 */
function captureRejection(statement: QueryStatement): ForbiddenException {
  try {
    hubAssertNoAccountsReference(statement);
  } catch (error) {
    return error as ForbiddenException;
  }
  throw new Error('expected hubAssertNoAccountsReference to throw');
}

function expectRejectionNaming(statement: QueryStatement, path: string): void {
  const rejection = captureRejection(statement);

  expect(rejection).toBeInstanceOf(ForbiddenException);
  expect(rejection.getStatus()).toBe(403);
  expect(rejection.getResponse()).toEqual({
    statusCode: 403,
    error: 'Forbidden',
    message: `Query on relation path "${path}" of HubApp is not allowed.`,
    translation: 'Errors.HubAppAccountsNotQueryable',
    params: { path, aggregate: 'HubApp' },
  });
}

describe('hubAssertNoAccountsReference', () => {
  describe('rejects references to accounts', () => {
    it('in a root where clause', () => {
      expectRejectionNaming(
        { where: { accounts: { email: { iLike: '%@example.test' } } } },
        'accounts.email',
      );
    });

    it('inside and', () => {
      expectRejectionNaming(
        {
          where: {
            and: [{ isActive: { eq: true } }, { accounts: { username: { eq: 'demo' } } }],
          },
        },
        'accounts.username',
      );
    });

    it('inside or', () => {
      expectRejectionNaming(
        { where: { or: [{ name: { iLike: '%portal%' } }, { accounts: { id: { in: ['a'] } } }] } },
        'accounts.id',
      );
    });

    it('inside not', () => {
      expectRejectionNaming(
        { where: { not: { accounts: { email: { isNull: true } } } } },
        'accounts.email',
      );
    });

    it('inside an array-valued not', () => {
      expectRejectionNaming(
        { where: { not: [{ accounts: { email: { eq: 'user@example.test' } } }] } } as never,
        'accounts.email',
      );
    });

    it('under an array-valued not INSIDE the accounts subtree, still naming the column', () => {
      expectRejectionNaming(
        { where: { accounts: { not: [{ email: { eq: 'user@example.test' } }] } } } as never,
        'accounts.email',
      );
    });

    it('inside logical operators nested several levels deep', () => {
      expectRejectionNaming(
        {
          where: {
            or: [
              { isActive: { eq: true } },
              { not: { and: [{ code: { eq: 'x' } }, { accounts: { username: { eq: 'demo' } } }] } },
            ],
          },
        },
        'accounts.username',
      );
    });

    it('through a multi-hop path, naming the full path', () => {
      expectRejectionNaming(
        { where: { accounts: { user: { name: { eq: 'Jane' } } } } },
        'accounts.user.name',
      );
    });

    it('through a logical operator inside the accounts subtree, naming the column', () => {
      expectRejectionNaming(
        { where: { accounts: { or: [{ email: { eq: 'a@example.test' } }] } } },
        'accounts.email',
      );
    });

    it('in the existence form with no column, naming the relation', () => {
      expectRejectionNaming({ where: { accounts: {} } } as never, 'accounts');
    });

    it('as a literal dotted key in where', () => {
      expectRejectionNaming(
        { where: { 'accounts.email': { eq: 'user@example.test' } } },
        'accounts.email',
      );
    });

    it('in an order field', () => {
      expectRejectionNaming(
        {
          order: [
            { field: 'name', dir: 'asc' },
            { field: 'accounts.email', dir: 'desc' },
          ],
        },
        'accounts.email',
      );
    });

    it('in an order field equal to the relation name', () => {
      expectRejectionNaming({ order: [{ field: 'accounts', dir: 'asc' }] }, 'accounts');
    });

    it('in an aggregation field', () => {
      expectRejectionNaming(
        { aggregation: { fields: [{ fn: 'count', field: 'accounts.id' }] } },
        'accounts.id',
      );
    });

    it('in an aggregation groupBy entry', () => {
      expectRejectionNaming(
        {
          aggregation: {
            fields: [{ fn: 'count', field: 'id' }],
            groupBy: ['isActive', 'accounts.email'],
          },
        },
        'accounts.email',
      );
    });
  });

  describe("depth-cap coupling with QueryDslValidator (the walker's one unguarded assumption)", () => {
    /**
     * Wraps `leaf` in `depth` nested `and` clauses. The innermost object — where `leaf`'s keys are
     * actually walked/validated — lands at nesting depth `1 + depth` (root `where` starts at depth
     * 1, matching `QueryDslValidator`'s own count in `query-dsl-validator.js`).
     */
    function nestAnd(leaf: WhereClause, depth: number): WhereClause {
      return depth <= 0 ? leaf : { [LOGICAL_OPERATOR.AND]: [nestAnd(leaf, depth - 1)] };
    }

    // One `accounts` reference nested exactly DEFAULT_MAX_DEPTH `and` wrappers below the root: the
    // innermost object is walked/validated at depth `1 + DEFAULT_MAX_DEPTH`, one past the cap both
    // sides share.
    const statement: QueryStatement = {
      where: nestAnd(
        { accounts: { email: { eq: 'past-the-cap@example.test' } } },
        DEFAULT_MAX_DEPTH,
      ),
    };

    it('does NOT throw from hubAssertNoAccountsReference — the walker gives up past its own depth cap', () => {
      // Honest documentation of `assertWhereClause`'s early return: this is not a bug fixed here,
      // it is the exact hole the next test proves is closed on the other side.
      expect(() => hubAssertNoAccountsReference(structuredClone(statement))).not.toThrow();
    });

    it('IS rejected by the real QueryDslValidator — the assumption that makes the early return safe', () => {
      // `DrizzleCriteria.implements()` calls `QueryDslValidator.validate(queryStatement ?? {})`
      // with no `options`, so every request path validates against this same DEFAULT_MAX_DEPTH.
      // If that default ever drifts from the walker's own cap, this statement would reach SQL
      // translation with its `accounts` reference unrejected by either side, and no test would
      // fail — this pins the coupling so one would.
      expect(() => QueryDslValidator.validate(structuredClone(statement))).toThrow(QueryDslError);
    });
  });

  describe('lets legitimate statements through untouched', () => {
    const legitimateStatements: Array<[string, QueryStatement]> = [
      ['a plain column filter', { where: { isActive: { eq: true } } }],
      ['an order on a column', { order: [{ field: 'name', dir: 'asc' }], limit: 10, offset: 20 }],
      ['an application dot-path order', { order: [{ field: 'application.name', dir: 'desc' }] }],
      ['an application nested where', { where: { application: { name: { iLike: '%crm%' } } } }],
      [
        'an aggregation over own columns',
        { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['isActive'] } },
      ],
      [
        'a column whose name only starts with the relation name',
        { where: { accountsCount: { gt: 1 } }, order: [{ field: 'accountsCount', dir: 'asc' }] },
      ],
      [
        'an array-valued not with no accounts reference',
        { where: { not: [{ isActive: { eq: true } }] } } as never,
      ],
    ];

    it.each(legitimateStatements)('%s', (_label, statement) => {
      const snapshot = structuredClone(statement);

      expect(() => hubAssertNoAccountsReference(statement)).not.toThrow();
      expect(statement).toEqual(snapshot);
    });

    it('undefined', () => {
      expect(() => hubAssertNoAccountsReference(undefined)).not.toThrow();
    });
  });
});
