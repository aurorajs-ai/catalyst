import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '../purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { businessPartnerPortalDecideExtractionStepTwo } from './business-partner-portal-decide-extraction-step-two.function.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

// Type-level proof, never executed: the real snapshot is assignable to the loose shape the pure
// functions read, so the services can pass it without a cast.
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
  header: { invoiceDate: '2026-10-01', supplierInvoiceNumber: 'F-1', taxAmount: 21 },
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
    isDoubtOpen: false,
    ...overrides,
  });

const readField = (scope: Scope, origin: Origin, code: string) => ({ scope, origin, code });

const RECONCILED_CODES = [
  'supplierInvoiceNumber',
  'invoiceDate',
  'supplierTin',
  'currencyCode',
  'subtotal',
  'taxAmount',
  'totalAmount',
];

describe('businessPartnerPortalDecideExtractionStepTwo', () => {
  describe('profile fields', () => {
    it('is not needed with an empty profile and no doubt', () => {
      expect(decide()).toEqual({
        isNeeded: false,
        requestedFields: [],
        isReconciliationRequested: false,
        isDoubtOpen: false,
        reconciledFields: [],
        reasons: [],
      });
    });

    it('requests a profile field, required or not, with its context and admitted values', () => {
      const result = decide({
        profile: [
          profileField(),
          profileField({
            extractionFieldId: 'field-2',
            code: 'costCenter',
            isRequired: false,
            profileContext: null,
            admittedValues: [],
          }),
        ],
      });

      expect(result.isNeeded).toBe(true);
      expect(result.requestedFields).toEqual([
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
        expect.objectContaining({ code: 'costCenter', isRequired: false, profileContext: null }),
      ]);
      expect(result.reasons).toEqual([
        { kind: 'PROFILE_FIELD', scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode' },
        { kind: 'PROFILE_FIELD', scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'costCenter' },
      ]);
    });

    it('does not copy the admitted values array of the profile', () => {
      const field = profileField();
      const result = decide({ profile: [field] });

      expect(result.requestedFields[0]!.admittedValues).not.toBe(field.admittedValues);
    });

    it('asks only the profile fields a successful run did not request yet', () => {
      const result = decide({
        profile: [profileField(), profileField({ extractionFieldId: 'f2', code: 'costCenter' })],
        extractedData: snapshot({
          stepTwo: {
            readFields: [readField(Scope.HEADER, Origin.CUSTOM, 'agencyCode')],
            isReconciled: false,
          },
        }),
      });

      expect(result.requestedFields.map(({ code }) => code)).toEqual(['costCenter']);
    });

    it('is not needed when every profile field was requested before and the doubt is closed', () => {
      const result = decide({
        profile: [profileField()],
        extractedData: snapshot({
          stepTwo: {
            readFields: [readField(Scope.HEADER, Origin.CUSTOM, 'agencyCode')],
            isReconciled: true,
          },
        }),
      });

      expect(result.isNeeded).toBe(false);
      expect(result.requestedFields).toEqual([]);
    });

    it('tells apart the same code under another scope or origin', () => {
      const result = decide({
        profile: [profileField({ scope: Scope.LINE, code: 'locator' })],
        extractedData: snapshot({
          stepTwo: {
            readFields: [readField(Scope.HEADER, Origin.CUSTOM, 'locator')],
            isReconciled: false,
          },
        }),
      });

      expect(result.requestedFields.map(({ code }) => code)).toEqual(['locator']);
    });

    it('reads an invoice without snapshot as having requested nothing', () => {
      const result = decide({ profile: [profileField()], extractedData: null });

      expect(result.requestedFields.map(({ code }) => code)).toEqual(['agencyCode']);
    });

    it('ignores the confidence keys of an old snapshot', () => {
      const old = snapshot({
        header: {
          invoiceDate: '2026-10-01',
          confidence: { invoiceDate: 0.01 },
        },
      });

      // Nothing is asked because a value had a low confidence: confidence is not read any more.
      expect(decide({ extractedData: old }).isNeeded).toBe(false);
    });
  });

  describe('the reconciliation of a doubtful invoice', () => {
    it('is requested while the doubt is open and no run reconciled it', () => {
      const result = decide({ isDoubtOpen: true });

      expect(result.isReconciliationRequested).toBe(true);
      expect(result.isDoubtOpen).toBe(true);
      expect(result.reasons).toEqual([{ kind: 'DOUBTFUL' }]);
    });

    it('needs step 2 on an open doubt even with no field to read', () => {
      const result = decide({ isDoubtOpen: true });

      expect(result.requestedFields).toEqual([]);
      expect(result.isNeeded).toBe(true);
    });

    it('is not requested again once a successful run made it, but the doubt stays open', () => {
      const result = decide({
        isDoubtOpen: true,
        extractedData: snapshot({ stepTwo: { readFields: [], isReconciled: true } }),
      });

      expect(result.isReconciliationRequested).toBe(false);
      expect(result.isDoubtOpen).toBe(true);
      // Nothing new to read, but the open doubt still ends in review: step 2 is needed.
      expect(result.isNeeded).toBe(true);
      expect(result.requestedFields).toEqual([]);
    });

    it('is requested again when the previous run did not make it (it failed or the adapter had none)', () => {
      const result = decide({
        isDoubtOpen: true,
        extractedData: snapshot({ stepTwo: { readFields: [], isReconciled: false } }),
      });

      expect(result.isReconciliationRequested).toBe(true);
    });

    it('is never requested once the doubt is accepted', () => {
      const result = decide({ isDoubtOpen: false, profile: [] });

      expect(result.isReconciliationRequested).toBe(false);
      expect(result.isDoubtOpen).toBe(false);
      expect(result.isNeeded).toBe(false);
    });

    it.each(RECONCILED_CODES)(
      'moves the profile field %s from the profile request to the reconciliation while it is requested',
      (code) => {
        const result = decide({
          isDoubtOpen: true,
          profile: [
            profileField({
              scope: Scope.HEADER,
              origin: Origin.FIXED,
              code,
              dictionaryContext: 'Dictionary text',
              profileContext: 'Supplier text',
            }),
            profileField({ extractionFieldId: 'f2', code: 'agencyCode' }),
          ],
        });

        expect(result.requestedFields.map((field) => field.code)).toEqual(['agencyCode']);
        expect(result.reconciledFields).toEqual([
          expect.objectContaining({
            code,
            dictionaryContext: 'Dictionary text',
            profileContext: 'Supplier text',
          }),
        ]);
        expect(result.reasons).toContainEqual({
          kind: 'PROFILE_FIELD',
          scope: Scope.HEADER,
          origin: Origin.CUSTOM,
          code: 'agencyCode',
        });
      },
    );

    it('keeps a LINE field or a custom field with a reconciled code in the profile request', () => {
      const result = decide({
        isDoubtOpen: true,
        profile: [
          profileField({ scope: Scope.LINE, origin: Origin.FIXED, code: 'subtotal' }),
          profileField({ extractionFieldId: 'f2', origin: Origin.CUSTOM, code: 'totalAmount' }),
        ],
      });

      expect(result.requestedFields.map(({ code }) => code)).toEqual(['subtotal', 'totalAmount']);
      expect(result.reconciledFields).toEqual([]);
    });

    it('asks a reconciled field as a profile field when no reconciliation is requested', () => {
      const result = decide({
        isDoubtOpen: false,
        profile: [profileField({ origin: Origin.FIXED, code: 'totalAmount' })],
      });

      expect(result.requestedFields.map(({ code }) => code)).toEqual(['totalAmount']);
      expect(result.reconciledFields).toEqual([]);
    });

    it('does not fold a field the reconciliation already made once: it asks it when it is new to the profile', () => {
      const result = decide({
        isDoubtOpen: true,
        profile: [profileField({ origin: Origin.FIXED, code: 'totalAmount' })],
        extractedData: snapshot({ stepTwo: { readFields: [], isReconciled: true } }),
      });

      expect(result.isReconciliationRequested).toBe(false);
      expect(result.requestedFields.map(({ code }) => code)).toEqual(['totalAmount']);
    });
  });
});
