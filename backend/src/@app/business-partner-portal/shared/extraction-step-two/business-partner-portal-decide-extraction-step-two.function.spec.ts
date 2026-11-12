import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '../purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { businessPartnerPortalDecideExtractionStepTwo } from './business-partner-portal-decide-extraction-step-two.function.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

// Type-level proof, never executed: the real snapshot is assignable to the loose shape the pure
// functions read, so the services of the next batches can pass it without a cast.
const assignableSnapshot = (
  real: BusinessPartnerPortalPurchaseInvoiceExtractedData,
): BusinessPartnerPortalExtractionStepTwoSnapshot => real;
void assignableSnapshot;

const profileField = (
  overrides: Partial<BusinessPartnerPortalEffectiveExtractionField> = {},
): BusinessPartnerPortalEffectiveExtractionField => ({
  extractionFieldId: 'field-1',
  scope: Scope.HEADER,
  origin: Origin.CUSTOM,
  code: 'agencyCode',
  dictionaryContext: 'Agency code',
  profileContext: 'Top right',
  isRequired: true,
  admittedValues: ['MAD01', 'BCN02'],
  ...overrides,
});

const snapshot = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoSnapshot> = {},
): BusinessPartnerPortalExtractionStepTwoSnapshot => ({
  header: {
    invoiceDate: '2026-10-01',
    supplierInvoiceNumber: 'F-1',
    taxAmount: 21,
  },
  positions: [{ position: { positionNumber: 1, description: 'Flight' } }],
  extraFields: [],
  ...overrides,
});

const decide = (
  overrides: Partial<Parameters<typeof businessPartnerPortalDecideExtractionStepTwo>[0]> = {},
) =>
  businessPartnerPortalDecideExtractionStepTwo({
    profile: [],
    extractedData: snapshot(),
    isDoubtful: false,
    isDoubtResolved: false,
    ...overrides,
  });

describe('businessPartnerPortalDecideExtractionStepTwo', () => {
  describe('profile trigger', () => {
    it('is needed when the profile has one field, required or not', () => {
      const decision = decide({ profile: [profileField({ isRequired: false })] });

      expect(decision.isNeeded).toBe(true);
      expect(decision.requestedFields).toHaveLength(1);
    });

    it('requests a profile field with the dictionary context, the profile context and the admitted values', () => {
      const { requestedFields } = decide({ profile: [profileField()] });

      expect(requestedFields).toEqual([
        {
          scope: Scope.HEADER,
          origin: Origin.CUSTOM,
          code: 'agencyCode',
          dictionaryContext: 'Agency code',
          profileContext: 'Top right',
          admittedValues: ['MAD01', 'BCN02'],
          choices: null,
          isRequired: true,
        },
      ]);
    });

    it('runs on the profile alone: nothing else triggers it without a doubt', () => {
      const decision = decide({ profile: [profileField()] });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['agencyCode']);
    });
  });

  describe('no confidence trigger', () => {
    it('is not needed with an empty profile and no doubt, whatever the snapshot holds', () => {
      expect(decide().isNeeded).toBe(false);
      expect(decide({ extractedData: null }).isNeeded).toBe(false);
    });
  });

  describe('combination and reasons', () => {
    it('requests a FIXED and a CUSTOM field of the same scope and code as two fields', () => {
      const decision = decide({
        profile: [
          profileField({ origin: Origin.FIXED, code: 'invoiceDate' }),
          profileField({ origin: Origin.CUSTOM, code: 'invoiceDate' }),
        ],
      });

      expect(decision.requestedFields.map((field) => field.origin).sort()).toEqual([
        Origin.CUSTOM,
        Origin.FIXED,
      ]);
    });

    it('reports one PROFILE_FIELD reason per profile field, in the profile order', () => {
      const decision = decide({
        profile: [
          profileField({ code: 'agencyCode' }),
          profileField({ scope: Scope.LINE, code: 'locator' }),
        ],
      });

      expect(decision.reasons).toEqual([
        { kind: 'PROFILE_FIELD', scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' },
        { kind: 'PROFILE_FIELD', scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator' },
      ]);
    });

    it('does not mutate its inputs', () => {
      const profile = [profileField()];
      const extractedData = snapshot();
      const before = structuredClone({ profile, extractedData });

      decide({ profile, extractedData });

      expect({ profile, extractedData }).toEqual(before);
    });
  });

  describe('doubtful invoice', () => {
    const reasons = [{ code: 'KEY_FIELD_MISSING', field: 'totalAmount' }] as const;
    const doubtfulSnapshot = (review: unknown = null) =>
      snapshot({
        taxBreakdowns: [{ percentage: 21, base: 100, amount: 21 }],
        doubt: { reasons: [...reasons], review: review as never },
      });

    it('is always needed, even with an empty profile', () => {
      const decision = decide({ isDoubtful: true, extractedData: doubtfulSnapshot() });

      expect(decision.isNeeded).toBe(true);
      expect(decision.isDoubtUnresolved).toBe(true);
      expect(decision.requestedFields).toEqual([]);
    });

    it('asks the doubt review when the stored review is null, with the reasons and the step 1 reading', () => {
      const decision = decide({ isDoubtful: true, extractedData: doubtfulSnapshot() });

      expect(decision.doubtReview).toEqual({
        reasons,
        stepOneReading: {
          header: { invoiceDate: '2026-10-01', supplierInvoiceNumber: 'F-1', taxAmount: 21 },
          positions: [{ positionNumber: 1, description: 'Flight' }],
          taxBreakdowns: [{ percentage: 21, base: 100, amount: 21 }],
          extraFields: [],
        },
      });
    });

    it('does not ask the doubt review again once the snapshot holds one', () => {
      const review = { actions: [], reconciled: true, humanReviewReason: null };
      const decision = decide({ isDoubtful: true, extractedData: doubtfulSnapshot(review) });

      expect(decision.doubtReview).toBeNull();
      expect(decision.isNeeded).toBe(true);
      expect(decision.isDoubtUnresolved).toBe(true);
    });

    it('treats isDoubtResolved as not doubtful: nothing to review and nothing needed', () => {
      const decision = decide({
        isDoubtful: true,
        isDoubtResolved: true,
        extractedData: doubtfulSnapshot(),
      });

      expect(decision.isDoubtUnresolved).toBe(false);
      expect(decision.doubtReview).toBeNull();
      expect(decision.isNeeded).toBe(false);
    });

    it('asks the profile fields and the doubt review together', () => {
      const decision = decide({
        isDoubtful: true,
        profile: [profileField()],
        extractedData: doubtfulSnapshot(),
      });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['agencyCode']);
      expect(decision.doubtReview).not.toBeNull();
    });

    it('has no review to ask for a doubtful invoice without a snapshot, but is still needed', () => {
      const decision = decide({ isDoubtful: true, extractedData: null });

      expect(decision.isNeeded).toBe(true);
      expect(decision.doubtReview).toBeNull();
    });

    it('is not doubtful when the document is not', () => {
      const decision = decide({ isDoubtful: false, extractedData: doubtfulSnapshot() });

      expect(decision.isDoubtUnresolved).toBe(false);
      expect(decision.doubtReview).toBeNull();
    });
  });
});
