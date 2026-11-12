import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '../purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { businessPartnerPortalDecideExtractionStepTwo } from './business-partner-portal-decide-extraction-step-two.function.js';
import type {
  BusinessPartnerPortalExtractionStepTwoDictionaryField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';

// Type-level proof, never executed: the real snapshot is assignable to the loose shape the pure
// functions read, so the services of the next batches can pass it without a cast.
const assignableSnapshot = (
  real: BusinessPartnerPortalPurchaseInvoiceExtractedData,
): BusinessPartnerPortalExtractionStepTwoSnapshot => real;
void assignableSnapshot;

const dictionary: BusinessPartnerPortalExtractionStepTwoDictionaryField[] = [
  { scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate', context: 'Date of issue' },
  { scope: Scope.HEADER, origin: Origin.FIXED, code: 'supplierInvoiceNumber', context: null },
  { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode', context: 'Agency code' },
  { scope: Scope.LINE, origin: Origin.FIXED, code: 'description', context: 'Line text' },
  { scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator', context: 'Booking locator' },
];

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
    dictionary,
    extractedData: snapshot(),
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
      const before = structuredClone({ profile, extractedData, dictionary });

      decide({ profile, extractedData });

      expect({ profile, extractedData, dictionary }).toEqual(before);
    });
  });

  describe('doubtful document', () => {
    it('requests a doubt-causing field', () => {
      const decision = decide({ doubtCausingCodes: ['invoiceDate'] });

      expect(decision.isNeeded).toBe(true);
      expect(decision.requestedFields).toEqual([
        expect.objectContaining({
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'invoiceDate',
          dictionaryContext: 'Date of issue',
        }),
      ]);
      expect(decision.reasons).toEqual([
        {
          kind: 'DOUBT_CAUSE',
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'invoiceDate',
        },
      ]);
    });

    it('asks a field once when the profile and the doubt both name it', () => {
      const decision = decide({
        profile: [profileField({ code: 'invoiceDate', origin: Origin.FIXED })],
        doubtCausingCodes: ['invoiceDate'],
      });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['invoiceDate']);
    });

    it('requests nothing extra for a non-doubtful invoice', () => {
      expect(decide({ doubtCausingCodes: [] }).isNeeded).toBe(false);
    });
  });
});
