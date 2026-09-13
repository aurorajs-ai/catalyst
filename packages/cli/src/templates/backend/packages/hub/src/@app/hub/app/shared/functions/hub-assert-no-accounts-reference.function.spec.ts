import { QueryStatement } from '@aurorajs.dev/core-back';
import { ForbiddenException } from '@nestjs/common';
import { hubAssertNoAccountsReference } from './hub-assert-no-accounts-reference.function';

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
