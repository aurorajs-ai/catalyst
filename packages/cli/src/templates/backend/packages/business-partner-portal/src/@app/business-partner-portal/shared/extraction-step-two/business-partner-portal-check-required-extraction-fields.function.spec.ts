import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { businessPartnerPortalCheckRequiredExtractionFields } from './business-partner-portal-check-required-extraction-fields.function.js';
import type { BusinessPartnerPortalExtractionStepTwoCurrentValues } from './business-partner-portal-extraction-step-two-values.types.js';

const profileField = (
  overrides: Partial<BusinessPartnerPortalEffectiveExtractionField>,
): BusinessPartnerPortalEffectiveExtractionField => ({
  extractionFieldId: 'field-1',
  scope: Scope.HEADER,
  origin: Origin.FIXED,
  code: 'supplierInvoiceNumber',
  dictionaryContext: null,
  profileContext: null,
  isRequired: true,
  admittedValues: [],
  ...overrides,
});

const values = (
  header: BusinessPartnerPortalExtractionStepTwoCurrentValues['header'] = { fixed: {}, custom: {} },
  positions: BusinessPartnerPortalExtractionStepTwoCurrentValues['positions'] = [],
): BusinessPartnerPortalExtractionStepTwoCurrentValues => ({
  header,
  positions,
  taxBreakdowns: [],
});

const position = (
  positionNumber: number,
  custom: Record<string, unknown> = {},
  fixed: Record<string, unknown> = {},
) => ({ id: `pos-${positionNumber}`, positionNumber, fixed, custom });

describe('businessPartnerPortalCheckRequiredExtractionFields', () => {
  describe('header fixed field', () => {
    it.each([
      ['null', null],
      ['undefined', undefined],
      ['a blank text', '   '],
      ['an empty text', ''],
      ['an empty list', []],
    ])('is missing when its value is %s', (_label, value) => {
      const missing = businessPartnerPortalCheckRequiredExtractionFields({
        profile: [profileField({})],
        current: values({ fixed: { supplierInvoiceNumber: value }, custom: {} }),
      });

      expect(missing).toEqual([
        {
          scope: Scope.HEADER,
          origin: Origin.FIXED,
          code: 'supplierInvoiceNumber',
          positionNumbers: null,
        },
      ]);
    });

    it('is missing when the column is absent from the current values', () => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [profileField({})],
          current: values(),
        }),
      ).toHaveLength(1);
    });

    it.each([
      ['a text', 'F-1'],
      ['zero', 0],
      ['false', false],
      ['a date', new Date('2026-10-01')],
      ['a non-empty list', ['a']],
    ])('is present with %s', (_label, value) => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [profileField({})],
          current: values({ fixed: { supplierInvoiceNumber: value }, custom: {} }),
        }),
      ).toEqual([]);
    });
  });

  describe('header custom field', () => {
    const agencyCode = profileField({ origin: Origin.CUSTOM, code: 'agencyCode' });

    it('is missing when the custom value is not stored', () => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [agencyCode],
          current: values(),
        }),
      ).toEqual([
        { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'agencyCode', positionNumbers: null },
      ]);
    });

    it('is read from the custom values, not from the fixed columns of the same code', () => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [agencyCode],
          current: values({ fixed: { agencyCode: 'FIXED-HAS-IT' }, custom: {} }),
        }),
      ).toHaveLength(1);
    });

    it('is present when stored', () => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [agencyCode],
          current: values({ fixed: {}, custom: { agencyCode: 'MAD01' } }),
        }),
      ).toEqual([]);
    });
  });

  describe('line field', () => {
    const locator = profileField({ scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator' });

    it('is missing when any position lacks it, and lists the positions that do', () => {
      const missing = businessPartnerPortalCheckRequiredExtractionFields({
        profile: [locator],
        current: values({ fixed: {}, custom: {} }, [
          position(1, { locator: 'A' }),
          position(2, { locator: 'B' }),
          position(3, { locator: ' ' }),
          position(4, { locator: 'D' }),
        ]),
      });

      expect(missing).toEqual([
        { scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator', positionNumbers: [3] },
      ]);
    });

    it('lists every position that lacks it, in ascending order', () => {
      const missing = businessPartnerPortalCheckRequiredExtractionFields({
        profile: [locator],
        current: values({ fixed: {}, custom: {} }, [
          position(3),
          position(1),
          position(2, { locator: 'B' }),
        ]),
      });

      expect(missing[0]?.positionNumbers).toEqual([1, 3]);
    });

    it('reads a fixed line field from the columns of each position', () => {
      const missing = businessPartnerPortalCheckRequiredExtractionFields({
        profile: [profileField({ scope: Scope.LINE, code: 'description' })],
        current: values({ fixed: {}, custom: {} }, [
          position(1, {}, { description: 'Flight' }),
          position(2, {}, { description: null }),
        ]),
      });

      expect(missing).toEqual([
        { scope: Scope.LINE, origin: Origin.FIXED, code: 'description', positionNumbers: [2] },
      ]);
    });

    it('is not missing on an invoice with no position: there is none to lack it', () => {
      expect(
        businessPartnerPortalCheckRequiredExtractionFields({
          profile: [locator],
          current: values(),
        }),
      ).toEqual([]);
    });
  });

  it('is empty when every required field has a value', () => {
    expect(
      businessPartnerPortalCheckRequiredExtractionFields({
        profile: [
          profileField({}),
          profileField({ origin: Origin.CUSTOM, code: 'agencyCode' }),
          profileField({ scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator' }),
        ],
        current: values(
          { fixed: { supplierInvoiceNumber: 'F-1' }, custom: { agencyCode: 'MAD01' } },
          [position(1, { locator: 'A' }), position(2, { locator: 'B' })],
        ),
      }),
    ).toEqual([]);
  });

  it('ignores the optional fields, however empty they are', () => {
    expect(
      businessPartnerPortalCheckRequiredExtractionFields({
        profile: [
          profileField({ isRequired: false }),
          profileField({
            scope: Scope.LINE,
            origin: Origin.CUSTOM,
            code: 'locator',
            isRequired: false,
          }),
        ],
        current: values({ fixed: {}, custom: {} }, [position(1)]),
      }),
    ).toEqual([]);
  });

  it('reports every missing required field, in the profile order', () => {
    const missing = businessPartnerPortalCheckRequiredExtractionFields({
      profile: [
        profileField({ origin: Origin.CUSTOM, code: 'agencyCode' }),
        profileField({ code: 'invoiceDate' }),
        profileField({ code: 'dueDate', isRequired: false }),
      ],
      current: values(),
    });

    expect(missing.map((field) => field.code)).toEqual(['agencyCode', 'invoiceDate']);
  });
});
