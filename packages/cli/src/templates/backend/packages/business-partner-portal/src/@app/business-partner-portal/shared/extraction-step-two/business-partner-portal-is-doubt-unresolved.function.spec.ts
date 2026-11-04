import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoFieldRead,
  type BusinessPartnerPortalExtractionStepTwoOutcome,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import { businessPartnerPortalIsDoubtUnresolved } from './business-partner-portal-is-doubt-unresolved.function.js';

const entry = (
  code: string,
  outcome: BusinessPartnerPortalExtractionStepTwoOutcome,
  isDiscrepant = false,
): BusinessPartnerPortalExtractionStepTwoFieldRead => ({
  scope: Scope.HEADER,
  origin: Origin.FIXED,
  code,
  positionId: null,
  positionNumber: null,
  stepOneValue: null,
  stepOneConfidence: null,
  stepTwoValue: null,
  discardedValues: [],
  outcome,
  isDiscrepant,
});

describe('businessPartnerPortalIsDoubtUnresolved', () => {
  it.each([
    ['EQUAL', OUTCOME.EQUAL, false],
    ['REPLACED without discrepancy', OUTCOME.REPLACED, false],
    ['KEPT_HUMAN_CORRECTION', OUTCOME.KEPT_HUMAN_CORRECTION, false],
    // A person already set the value: what step 1 read no longer decides anything.
    ['EQUAL with a discrepancy', OUTCOME.EQUAL, true],
    ['KEPT_HUMAN_CORRECTION with a discrepancy', OUTCOME.KEPT_HUMAN_CORRECTION, true],
  ])('treats %s as confirmed', (_label, outcome, isDiscrepant) => {
    expect(
      businessPartnerPortalIsDoubtUnresolved(
        [entry('totalAmount', outcome, isDiscrepant)],
        ['totalAmount'],
      ),
    ).toBe(false);
  });

  it('is unresolved when a causing field was NOT_FOUND', () => {
    expect(
      businessPartnerPortalIsDoubtUnresolved(
        [entry('totalAmount', OUTCOME.NOT_FOUND)],
        ['totalAmount'],
      ),
    ).toBe(true);
  });

  it('is unresolved when a causing field is discrepant', () => {
    expect(
      businessPartnerPortalIsDoubtUnresolved(
        [entry('totalAmount', OUTCOME.REPLACED, true)],
        ['totalAmount'],
      ),
    ).toBe(true);
  });

  it('is unresolved when a causing field has no entry: nothing confirmed it', () => {
    expect(
      businessPartnerPortalIsDoubtUnresolved(
        [entry('invoiceDate', OUTCOME.EQUAL)],
        ['totalAmount'],
      ),
    ).toBe(true);
  });

  it('ignores the entries of fields that did not cause the doubt', () => {
    expect(
      businessPartnerPortalIsDoubtUnresolved(
        [entry('totalAmount', OUTCOME.EQUAL), entry('invoiceDate', OUTCOME.NOT_FOUND, true)],
        ['totalAmount'],
      ),
    ).toBe(false);
  });

  it('is resolved with no causing field', () => {
    expect(businessPartnerPortalIsDoubtUnresolved([], [])).toBe(false);
  });
});
