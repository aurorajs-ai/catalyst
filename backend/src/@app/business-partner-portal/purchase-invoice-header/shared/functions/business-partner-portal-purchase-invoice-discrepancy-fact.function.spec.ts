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

  it('is false when that read is not discrepant', () => {
    expect(scalarFact([read({ isDiscrepant: false, outcome: 'EQUAL' })], field)).toBe(false);
  });

  it('is false when step 2 did not read the field', () => {
    expect(scalarFact([read({ code: 'supplierTin' })], field)).toBe(false);
  });

  it('is false without reads', () => {
    expect(scalarFact(null, field)).toBe(false);
    expect(scalarFact([], field)).toBe(false);
  });

  it('does not answer for a CUSTOM read of the same code', () => {
    expect(scalarFact([read({ origin: Origin.CUSTOM })], field)).toBe(false);
  });

  it('does not answer for a LINE read of the same code', () => {
    expect(scalarFact([read({ scope: Scope.LINE, positionNumber: 1 })], field)).toBe(false);
  });

  it('answers a CUSTOM field only from its CUSTOM read', () => {
    const custom = { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' };

    expect(scalarFact([read({ origin: Origin.CUSTOM, code: 'agencyCode' })], custom)).toBe(true);
    expect(scalarFact([read({ code: 'agencyCode' })], custom)).toBe(false);
  });
});

describe('businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact', () => {
  const field = { scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator' };
  const positions = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }];
  const linePosition = (
    positionNumber: number,
    isDiscrepant: boolean,
    extra: Partial<BusinessPartnerPortalExtractionStepTwoFieldRead> = {},
  ) =>
    read({
      scope: Scope.LINE,
      origin: Origin.CUSTOM,
      code: 'locator',
      positionId: `p${positionNumber}`,
      positionNumber,
      isDiscrepant,
      ...extra,
    });

  it('gives one boolean per position, in the order of the positions', () => {
    expect(
      lineFact(
        [linePosition(3, false), linePosition(2, true), linePosition(1, false)],
        field,
        positions,
      ),
    ).toEqual([false, true, false]);
  });

  it('marks every discrepant position', () => {
    expect(
      lineFact(
        [linePosition(1, true), linePosition(2, false), linePosition(3, true)],
        field,
        positions,
      ),
    ).toEqual([true, false, true]);
  });

  it('is false for a position step 2 did not read', () => {
    expect(lineFact([linePosition(2, true)], field, positions)).toEqual([false, true, false]);
  });

  it('is all false without reads, still one entry per position', () => {
    expect(lineFact(null, field, positions)).toEqual([false, false, false]);
    expect(lineFact([], field, positions)).toEqual([false, false, false]);
  });

  it('is an empty list for an invoice without positions', () => {
    expect(lineFact([linePosition(1, true)], field, [])).toEqual([]);
    expect(lineFact(null, field, [])).toEqual([]);
  });

  it('ignores a read of another code, another origin or a HEADER read', () => {
    expect(
      lineFact(
        [
          linePosition(1, true, { code: 'other' }),
          linePosition(2, true, { origin: Origin.FIXED }),
          read({ origin: Origin.CUSTOM, code: 'locator', positionId: 'p3', isDiscrepant: true }),
        ],
        field,
        positions,
      ),
    ).toEqual([false, false, false]);
  });
});
