import { BadRequestException } from '@nestjs/common';

import { businessPartnerPortalAssertTenantReadStatement } from './business-partner-portal-assert-tenant-read-statement.function.js';

const TRANSLATION = 'businessPartnerPortal.error.tenantReadStatementNotAllowed';

// Relation, unknown-key and shape rejection belong to `@TenantConstraint` (core-back) and run
// before this function; this spec covers only the BC rule on the internal `notes` column.
describe('businessPartnerPortalAssertTenantReadStatement', () => {
  it.each([
    ['no statements at all (undefined or null)', [undefined, null]],
    ['an empty statement', [{}]],
    ['an own-column leaf filter', [{ where: { status: { eq: 'UPLOADED' } } }]],
    [
      'and/or/not combinations of own columns',
      [
        {
          where: {
            and: [
              { documentNumber: { iLike: '%2026%' } },
              { or: [{ status: { eq: 'UPLOADED' } }, { status: { eq: 'VALIDATED' } }] },
              { not: { documentType: { isNull: true } } },
            ],
          },
        },
      ],
    ],
    ['order on own columns', [{ order: [{ field: 'createdAt', dir: 'desc' }] }]],
    [
      'aggregation over an own column',
      [{ aggregation: { fields: [{ fn: 'max', field: 'createdAt' }] } }],
    ],
    [
      'groupBy over an own column',
      [{ aggregation: { fields: [{ field: 'id', fn: 'count' }], groupBy: ['status'] } }],
    ],
    [
      'the exact constraint @TenantConstraint composes (and + tenantId in)',
      [{ where: { and: [{ status: { eq: 'UPLOADED' } }, { tenantId: { in: ['tenant-a'] } }] } }],
    ],
    ['limit and offset', [{ limit: 10, offset: 20 }]],
  ])('accepts %s', (_label, statements) => {
    expect(() => businessPartnerPortalAssertTenantReadStatement(...statements)).not.toThrow();
  });

  it.each([
    ['a filter on notes', { where: { notes: { iLike: '%secret%' } } }],
    ['a filter on notes under and', { where: { and: [{ notes: { eq: 'x' } }] } }],
    [
      'a filter on notes under or',
      { where: { or: [{ status: { eq: 'X' } }, { notes: { eq: 'x' } }] } },
    ],
    ['a filter on notes under not', { where: { not: { notes: { isNull: true } } } }],
    [
      'a filter on notes at depth under and/or/not',
      { where: { and: [{ or: [{ not: { notes: { eq: 'x' } } }] }] } },
    ],
    ['an order on notes', { order: [{ field: 'notes', dir: 'asc' }] }],
    ['an aggregation field on notes', { aggregation: { fields: [{ fn: 'max', field: 'notes' }] } }],
    [
      'a groupBy on notes',
      { aggregation: { fields: [{ field: 'id', fn: 'count' }], groupBy: ['notes'] } },
    ],
  ])('rejects %s in query and in constraint', (_label, statement) => {
    for (const statements of [
      [statement, undefined],
      [undefined, statement],
    ]) {
      let thrown: unknown;
      try {
        businessPartnerPortalAssertTenantReadStatement(...statements);
      } catch (error) {
        thrown = error;
      }

      expect(thrown).toBeInstanceOf(BadRequestException);
      expect((thrown as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: TRANSLATION,
      });
    }
  });
});
