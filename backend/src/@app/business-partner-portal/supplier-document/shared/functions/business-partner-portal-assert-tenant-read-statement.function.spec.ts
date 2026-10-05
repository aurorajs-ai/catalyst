import { BadRequestException } from '@nestjs/common';

import { businessPartnerPortalAssertTenantReadStatement } from './business-partner-portal-assert-tenant-read-statement.function.js';

const TRANSLATION = 'businessPartnerPortal.error.tenantReadStatementNotAllowed';

describe('businessPartnerPortalAssertTenantReadStatement', () => {
  it.each([
    ['no statements at all (undefined or null)', [undefined, null]],
    ['an empty statement', [{}]],
    ['an own-column leaf filter', [{ where: { status: { eq: 'UPLOADED' } } }]],
    [
      'several operators on one own column',
      [{ where: { createdAt: { gte: '2026-01-01', lte: '2026-12-31' } } }],
    ],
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
    ['limit and offset', [{ limit: 10, offset: 20 }]],
    [
      'the exact constraint @TenantConstraint composes (and + tenantId in)',
      [{ where: { and: [{ status: { eq: 'UPLOADED' } }, { tenantId: { in: ['tenant-a'] } }] } }],
    ],
    [
      'the nullable-tenant constraint shape (or + isNull + in)',
      [{ where: { or: [{ tenantId: { isNull: true } }, { tenantId: { in: ['tenant-a'] } }] } }],
    ],
  ])('accepts %s', (_label, statements) => {
    expect(() => businessPartnerPortalAssertTenantReadStatement(...statements)).not.toThrow();
  });

  const ibanOracle = {
    legalEntity: { businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } },
  };

  it.each([
    ['relations', { relations: { legalEntity: true } }],
    ['include', { include: { legalEntity: true } }],
    ['aggregation', { aggregation: { fields: [{ fn: 'count', field: 'id' }] } }],
    ['group', { group: ['status'] }],
    ['attributes', { attributes: ['id'] }],
    ['an unknown top-level key', { foo: 1 }],
    ['a relation filter inside where (the IBAN oracle)', { where: ibanOracle }],
    [
      'a relation filter nested under and',
      { where: { and: [{ status: { eq: 'X' } }, ibanOracle] } },
    ],
    ['a relation filter nested under or', { where: { or: [ibanOracle] } }],
    ['a relation filter nested under not', { where: { not: ibanOracle } }],
    ['a relation key with a leaf-looking value', { where: { legalEntity: { eq: 'x' } } }],
    ['an unknown column in where', { where: { nope: { eq: 'x' } } }],
    ['a non-leaf object under an own column', { where: { status: { nested: { eq: 'x' } } } }],
    ['an empty leaf under an own column', { where: { status: {} } }],
    ['a non-object value under an own column', { where: { status: 'UPLOADED' } }],
    ['a non-array and', { where: { and: { status: { eq: 'X' } } } }],
    ['a dot-path order', { order: [{ field: 'legalEntity.name', dir: 'asc' }] }],
    ['a filter on the internal notes', { where: { notes: { iLike: '%secret%' } } }],
    ['a filter on the internal notes under and', { where: { and: [{ notes: { eq: 'x' } }] } }],
    ['an order on the internal notes', { order: [{ field: 'notes', dir: 'asc' }] }],
    ['an order on an unknown column', { order: [{ field: 'nope', dir: 'asc' }] }],
    ['an order that is not an array', { order: 'createdAt' }],
    ['a where that is not an object', { where: 'x' }],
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

  it.each([
    ['a string', 'x'],
    ['an array', []],
    ['a number', 1],
  ])('rejects %s as a statement with a 400, not a TypeError', (_label, statement) => {
    expect(() => businessPartnerPortalAssertTenantReadStatement(statement)).toThrow(
      BadRequestException,
    );
  });
});
