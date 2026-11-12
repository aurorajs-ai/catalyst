import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import { businessPartnerPortalMergeExtractionStepTwoDiscrepancies } from './business-partner-portal-merge-extraction-step-two-discrepancies.function.js';

const stored = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy> = {},
): BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy => ({
  scope: Scope.HEADER,
  origin: Origin.CUSTOM,
  code: 'agencyCode',
  positionId: null,
  ...overrides,
});

const read = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoFieldRead> = {},
): BusinessPartnerPortalExtractionStepTwoFieldRead => ({
  scope: Scope.HEADER,
  origin: Origin.CUSTOM,
  code: 'agencyCode',
  positionId: null,
  positionNumber: null,
  stepOneValue: 'A',
  stepTwoValue: 'B',
  discardedValues: [],
  outcome: 'REPLACED',
  isDiscrepant: true,
  ...overrides,
});

const merge = businessPartnerPortalMergeExtractionStepTwoDiscrepancies;

describe('businessPartnerPortalMergeExtractionStepTwoDiscrepancies', () => {
  it('keeps the discrepancy of a field this run did not read', () => {
    expect(merge({ previous: [stored()], entries: [] })).toEqual([stored()]);
  });

  it('replaces the previous entries of a field this run read: a discrepancy that went away is removed', () => {
    const merged = merge({
      previous: [stored()],
      entries: [read({ isDiscrepant: false, outcome: 'EQUAL' })],
    });

    expect(merged).toEqual([]);
  });

  it('adds the discrepant fields this run read, one per position for a line field', () => {
    const merged = merge({
      previous: [],
      entries: [
        read(),
        read({ scope: Scope.LINE, code: 'locator', positionId: 'p1', positionNumber: 1 }),
        read({
          scope: Scope.LINE,
          code: 'locator',
          positionId: 'p2',
          positionNumber: 2,
          isDiscrepant: false,
        }),
      ],
    });

    expect(merged).toEqual([
      stored(),
      stored({ scope: Scope.LINE, code: 'locator', positionId: 'p1' }),
    ]);
  });

  it('matches a field by scope, origin and code: a FIXED field does not replace a CUSTOM one of the same code', () => {
    const merged = merge({
      previous: [stored()],
      entries: [read({ origin: Origin.FIXED, isDiscrepant: false, outcome: 'EQUAL' })],
    });

    expect(merged).toEqual([stored()]);
  });

  it('does not mutate its inputs', () => {
    const previous = [stored()];
    const entries = [read({ isDiscrepant: false })];
    const before = structuredClone({ previous, entries });

    merge({ previous, entries });

    expect({ previous, entries }).toEqual(before);
  });
});
