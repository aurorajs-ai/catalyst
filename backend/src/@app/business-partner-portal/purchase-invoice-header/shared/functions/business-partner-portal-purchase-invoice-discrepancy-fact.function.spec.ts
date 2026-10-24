import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from '../services/business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';
import {
  businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact as lineFact,
  businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact as scalarFact,
} from './business-partner-portal-purchase-invoice-discrepancy-fact.function.js';

const entry = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy> = {},
): BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy => ({
  scope: Scope.HEADER,
  origin: Origin.FIXED,
  code: 'supplierInvoiceNumber',
  positionId: null,
  ...overrides,
});

describe('businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact', () => {
  const field = { scope: Scope.HEADER, origin: Origin.FIXED, code: 'supplierInvoiceNumber' };

  it('is true when the column holds an entry of the same scope, origin and code', () => {
    expect(scalarFact([entry()], field)).toBe(true);
  });

  it('is false when the column does not list the field', () => {
    expect(scalarFact([entry({ code: 'supplierTin' })], field)).toBe(false);
  });

  it('is false for an empty column', () => {
    expect(scalarFact([], field)).toBe(false);
  });

  it('does not answer for a CUSTOM entry of the same code', () => {
    expect(scalarFact([entry({ origin: Origin.CUSTOM })], field)).toBe(false);
  });

  it('does not answer for a LINE entry of the same code', () => {
    expect(scalarFact([entry({ scope: Scope.LINE, positionId: 'p1' })], field)).toBe(false);
  });

  it('answers a CUSTOM field only from its CUSTOM entry', () => {
    const custom = { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' };

    expect(scalarFact([entry({ origin: Origin.CUSTOM, code: 'agencyCode' })], custom)).toBe(true);
    expect(scalarFact([entry({ code: 'agencyCode' })], custom)).toBe(false);
  });
});

describe('businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact', () => {
  const field = { scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator' };
  const positions = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }];
  const onPosition = (
    positionNumber: number,
    extra: Partial<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy> = {},
  ) =>
    entry({
      scope: Scope.LINE,
      origin: Origin.CUSTOM,
      code: 'locator',
      positionId: `p${positionNumber}`,
      ...extra,
    });

  it('gives one boolean per position, in the order of the positions', () => {
    expect(lineFact([onPosition(3), onPosition(2)], field, positions)).toEqual([false, true, true]);
  });

  it('marks only the positions listed', () => {
    expect(lineFact([onPosition(2)], field, positions)).toEqual([false, true, false]);
  });

  it('is all false for an empty column, still one entry per position', () => {
    expect(lineFact([], field, positions)).toEqual([false, false, false]);
  });

  it('is an empty list for an invoice without positions', () => {
    expect(lineFact([onPosition(1)], field, [])).toEqual([]);
    expect(lineFact([], field, [])).toEqual([]);
  });

  it('ignores a position that no longer exists: its entry matches no position', () => {
    expect(lineFact([onPosition(9)], field, positions)).toEqual([false, false, false]);
  });

  it('ignores an entry of another code, another origin or a HEADER entry', () => {
    expect(
      lineFact(
        [
          onPosition(1, { code: 'other' }),
          onPosition(2, { origin: Origin.FIXED }),
          entry({ origin: Origin.CUSTOM, code: 'locator', positionId: 'p3' }),
        ],
        field,
        positions,
      ),
    ).toEqual([false, false, false]);
  });
});
