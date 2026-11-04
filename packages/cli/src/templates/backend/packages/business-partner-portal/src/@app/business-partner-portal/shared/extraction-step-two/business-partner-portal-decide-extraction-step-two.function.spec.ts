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
    confidence: { invoiceDate: 0.95, supplierInvoiceNumber: 0.9, taxAmount: 0.3 },
  },
  positions: [
    {
      position: { positionNumber: 1, description: 'Flight' },
      confidence: { positionNumber: null, description: 0.9 },
    },
  ],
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
    confidenceThreshold: 0.8,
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

    it('runs on the profile alone when the threshold is null', () => {
      const decision = decide({
        profile: [profileField()],
        confidenceThreshold: null,
        extractedData: snapshot({
          header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.1 } },
        }),
      });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['agencyCode']);
    });
  });

  describe('low-confidence trigger', () => {
    const lowInvoiceDate = snapshot({
      header: {
        invoiceDate: '2026-10-01',
        supplierInvoiceNumber: 'F-1',
        confidence: { invoiceDate: 0.6, supplierInvoiceNumber: 0.9 },
      },
    });

    it('is needed with an empty profile when a dictionary field with a value is under the threshold', () => {
      expect(decide({ extractedData: lowInvoiceDate }).isNeeded).toBe(true);
    });

    it('requests a low-confidence field outside the profile with its dictionary context only', () => {
      expect(decide({ extractedData: lowInvoiceDate }).requestedFields).toEqual([
        {
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'invoiceDate',
          dictionaryContext: 'Date of issue',
          profileContext: null,
          admittedValues: [],
          choices: null,
          isRequired: false,
        },
      ]);
    });

    it('is not needed when every confidence is at or above the threshold', () => {
      const decision = decide({
        extractedData: snapshot({
          header: {
            invoiceDate: '2026-10-01',
            confidence: { invoiceDate: 0.8, supplierInvoiceNumber: 0.9 },
          },
        }),
      });

      expect(decision).toEqual({ isNeeded: false, requestedFields: [], reasons: [] });
    });

    it('is not needed with a null threshold, whatever the confidences are', () => {
      expect(decide({ extractedData: lowInvoiceDate, confidenceThreshold: null }).isNeeded).toBe(
        false,
      );
    });

    it('ignores a field without a value, even with a low confidence', () => {
      const decision = decide({
        extractedData: snapshot({
          header: { invoiceDate: null, confidence: { invoiceDate: 0.1 } },
        }),
      });

      expect(decision.isNeeded).toBe(false);
    });

    it('ignores a field with no confidence: a computed value was not read', () => {
      const decision = decide({
        extractedData: snapshot({
          header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: null } },
        }),
      });

      expect(decision.isNeeded).toBe(false);
    });

    it('ignores a low-confidence field that is not in the dictionary, such as a tax amount', () => {
      const decision = decide({
        extractedData: snapshot({
          header: { taxAmount: 21, confidence: { taxAmount: 0.1 } },
        }),
      });

      expect(decision.isNeeded).toBe(false);
    });

    it('treats a header custom field read by the OCR as a dictionary field with its own confidence', () => {
      const decision = decide({
        extractedData: snapshot({
          extraFields: [{ name: 'agencyCode', value: 'MAD01', confidence: 0.42 }],
        }),
      });

      expect(decision.requestedFields).toEqual([
        expect.objectContaining({
          scope: Scope.HEADER,
          origin: Origin.CUSTOM,
          code: 'agencyCode',
          dictionaryContext: 'Agency code',
        }),
      ]);
    });

    it('ignores an OCR extra field the dictionary does not hold, and one without a value', () => {
      const decision = decide({
        extractedData: snapshot({
          extraFields: [
            { name: 'unknownField', value: 'x', confidence: 0.1 },
            { name: 'agencyCode', value: '  ', confidence: 0.1 },
          ],
        }),
      });

      expect(decision.isNeeded).toBe(false);
    });

    it('reads a snapshot written before extraFields existed as having none', () => {
      const { extraFields: _omitted, ...withoutExtraFields } = snapshot();

      expect(decide({ extractedData: withoutExtraFields }).isNeeded).toBe(false);
    });

    it('works without any snapshot', () => {
      expect(decide({ extractedData: null }).isNeeded).toBe(false);
      expect(decide({ extractedData: null, profile: [profileField()] }).isNeeded).toBe(true);
    });

    it('requests a LINE code once, whichever positions are low, and keeps the lowest confidence', () => {
      const decision = decide({
        extractedData: snapshot({
          positions: [
            {
              position: { positionNumber: 1, description: 'Flight' },
              confidence: { description: 0.7 },
            },
            {
              position: { positionNumber: 2, description: 'Hotel' },
              confidence: { description: 0.5 },
            },
            {
              position: { positionNumber: 3, description: 'Taxi' },
              confidence: { description: 0.99 },
            },
          ],
        }),
      });

      expect(decision.requestedFields).toHaveLength(1);
      expect(decision.requestedFields[0]).toMatchObject({ scope: Scope.LINE, code: 'description' });
      expect(decision.reasons).toEqual([
        {
          kind: 'LOW_CONFIDENCE',
          scope: Scope.LINE,
          origin: Origin.FIXED,
          code: 'description',
          confidence: 0.5,
        },
      ]);
    });
  });

  describe('combination and reasons', () => {
    it('lets the profile row win over the low-confidence one for the same field, and reports both reasons', () => {
      const decision = decide({
        profile: [
          profileField({
            scope: Scope.HEADER,
            origin: Origin.FIXED,
            code: 'invoiceDate',
            dictionaryContext: 'Date of issue',
            profileContext: 'Next to the logo',
          }),
        ],
        extractedData: snapshot({
          header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.6 } },
        }),
      });

      expect(decision.requestedFields).toEqual([
        expect.objectContaining({ code: 'invoiceDate', profileContext: 'Next to the logo' }),
      ]);
      expect(decision.reasons.map((reason) => reason.kind).sort()).toEqual([
        'LOW_CONFIDENCE',
        'PROFILE_FIELD',
      ]);
    });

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

  describe('threshold validation', () => {
    it.each([
      ['a text', '0.8'],
      ['NaN', Number.NaN],
      ['a negative number', -0.1],
      ['a number above 1', 1.1],
      ['a boolean', true],
    ])('fails visibly with %s', (_label, threshold) => {
      expect(() => decide({ confidenceThreshold: threshold })).toThrow(
        'businessPartnerPortal.extractionStepTwo.confidenceThreshold',
      );
    });

    it.each([0, 0.5, 1])('accepts %s', (threshold) => {
      expect(() => decide({ confidenceThreshold: threshold })).not.toThrow();
    });

    it('reads a missing value as null: the trigger is off', () => {
      expect(decide({ confidenceThreshold: undefined }).isNeeded).toBe(false);
    });
  });

  describe('doubtful document', () => {
    it('requests a doubt-causing field even when its confidence is above the step 2 threshold', () => {
      // invoiceDate 0.95 is above the 0.8 step 2 threshold: only the doubt can request it.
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

    it('requests it even with the step 2 trigger off (null threshold)', () => {
      const decision = decide({ doubtCausingCodes: ['invoiceDate'], confidenceThreshold: null });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['invoiceDate']);
    });

    it('asks a field once when the profile, the low confidence and the doubt all name it', () => {
      const decision = decide({
        profile: [profileField({ code: 'invoiceDate', origin: Origin.FIXED })],
        extractedData: snapshot({
          header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.1 } },
        }),
        doubtCausingCodes: ['invoiceDate'],
      });

      expect(decision.requestedFields.map((field) => field.code)).toEqual(['invoiceDate']);
    });

    it('requests nothing extra for a non-doubtful invoice', () => {
      expect(decide({ doubtCausingCodes: [] }).isNeeded).toBe(false);
    });
  });
});
