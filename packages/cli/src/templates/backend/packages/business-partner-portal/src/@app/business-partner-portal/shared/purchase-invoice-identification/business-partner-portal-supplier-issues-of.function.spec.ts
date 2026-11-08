// Pure function test — no DI, no decorators.
import { businessPartnerPortalSupplierIssuesOf } from './business-partner-portal-supplier-issues-of.function.js';

const mismatch = { readTin: 'A70000047', supplierTin: 'B70000013' };

describe('businessPartnerPortalSupplierIssuesOf', () => {
  it('maps NOT_FOUND to WITHOUT_SUPPLIER', () => {
    expect(
      businessPartnerPortalSupplierIssuesOf({ status: 'NOT_FOUND', tinMismatch: null }),
    ).toEqual(['WITHOUT_SUPPLIER']);
  });

  it('maps SEVERAL to SEVERAL_SUPPLIERS', () => {
    expect(businessPartnerPortalSupplierIssuesOf({ status: 'SEVERAL', tinMismatch: null })).toEqual(
      ['SEVERAL_SUPPLIERS'],
    );
  });

  it('maps a tin mismatch alone to SUPPLIER_TIN_MISMATCH, never to WITHOUT_SUPPLIER', () => {
    expect(
      businessPartnerPortalSupplierIssuesOf({ status: 'TIN_MISMATCH', tinMismatch: mismatch }),
    ).toEqual(['SUPPLIER_TIN_MISMATCH']);
  });

  it('adds the mismatch next to SEVERAL_SUPPLIERS when several suppliers match', () => {
    expect(
      businessPartnerPortalSupplierIssuesOf({ status: 'SEVERAL', tinMismatch: mismatch }),
    ).toEqual(['SEVERAL_SUPPLIERS', 'SUPPLIER_TIN_MISMATCH']);
  });

  it.each(['KEPT', 'ASSIGNED_BY_CHANNEL', 'ASSIGNED_BY_TIN', 'ASSIGNED_BY_RULE'] as const)(
    'yields no issue when the supplier is %s',
    (status) => {
      expect(businessPartnerPortalSupplierIssuesOf({ status, tinMismatch: null })).toEqual([]);
    },
  );
});
