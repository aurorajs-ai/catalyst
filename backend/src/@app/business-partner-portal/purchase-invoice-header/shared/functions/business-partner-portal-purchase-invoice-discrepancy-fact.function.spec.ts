import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';
import {
  businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact as lineFact,
  businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact as scalarFact,
} from './business-partner-portal-purchase-invoice-discrepancy-fact.function.js';

const read = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoFieldRead>,
): BusinessPartnerPortalExtractionStepTwoFieldRead => ({
  scope: Scope.HEADER,
  origin: Origin.FIXED,
  code: 'supplierInvoiceNumber',
  positionId: null,
  positionNumber: null,
  stepOneValue: 'A',
  stepOneConfidence: null,
  stepTwoValue: 'B',
  discardedValues: [],
  outcome: 'REPLACED',
  isDiscrepant: true,
  ...overrides,
});

describe('businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact', () => {
  const field = { scope: Scope.HEADER, origin: Origin.FIXED, code: 'supplierInvoiceNumber' };

  it('is true when the read of the same scope, origin and code is discrepant', () => {
    expect(scalarFact([read({})], field)).toBe(true);
  });

  it('is null when that read is not discrepant', () => {
    expect(scalarFact([read({ isDiscrepant: false, outcome: 'EQUAL' })], field)).toBeNull();
  });

  it('is null when step 2 did not read the field', () => {
    expect(scalarFact([read({ code: 'supplierTin' })], field)).toBeNull();
  });

  it('is null without reads', () => {
    expect(scalarFact(null, field)).toBeNull();
    expect(scalarFact([], field)).toBeNull();
  });

  it('does not answer for a CUSTOM read of the same code', () => {
    expect(scalarFact([read({ origin: Origin.CUSTOM })], field)).toBeNull();
  });

  it('does not answer for a LINE read of the same code', () => {
    expect(scalarFact([read({ scope: Scope.LINE, positionNumber: 1 })], field)).toBeNull();
  });

  it('answers a CUSTOM field only from its CUSTOM read', () => {
    const custom = { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' };

    expect(scalarFact([read({ origin: Origin.CUSTOM, code: 'agencyCode' })], custom)).toBe(true);
    expect(scalarFact([read({ code: 'agencyCode' })], custom)).toBeNull();
  });
});

describe('businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact', () => {
  const field = { origin: Origin.CUSTOM, code: 'locator' };
  const linePosition = (positionNumber: number, isDiscrepant: boolean, extra = {}) =>
    read({
      scope: Scope.LINE,
      origin: Origin.CUSTOM,
      code: 'locator',
      positionId: `p${positionNumber}`,
      positionNumber,
      isDiscrepant,
      ...extra,
    });

  it('has one value per read position, true or null, in ascending position number', () => {
    expect(
      lineFact([linePosition(3, true), linePosition(1, false), linePosition(2, true)], field),
    ).toEqual([null, true, true]);
  });

  it('is [null, true] when only the second position is discrepant', () => {
    expect(lineFact([linePosition(1, false), linePosition(2, true)], field)).toEqual([null, true]);
  });

  it('is an empty list without reads', () => {
    expect(lineFact(null, field)).toEqual([]);
    expect(lineFact([], field)).toEqual([]);
  });

  it('is an empty list for a field step 2 did not read', () => {
    expect(lineFact([linePosition(1, true, { code: 'other' })], field)).toEqual([]);
  });

  it('does not answer for the FIXED field of the same code', () => {
    expect(lineFact([linePosition(1, true, { origin: Origin.FIXED })], field)).toEqual([]);
  });

  it('ignores a HEADER read of the same origin and code', () => {
    expect(
      lineFact([read({ origin: Origin.CUSTOM, code: 'locator', isDiscrepant: true })], field),
    ).toEqual([]);
  });
});
