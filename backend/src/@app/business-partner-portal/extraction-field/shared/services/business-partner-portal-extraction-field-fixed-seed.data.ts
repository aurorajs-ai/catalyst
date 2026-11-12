/**
 * Fixed rows of the extraction field dictionary: the header and line fields the invoice mapping
 * READS FROM THE DOCUMENT (17 HEADER, 4 LINE). Values the pipeline computes or resolves
 * (`paidAmount`, `legalEntityId`, `positionNumber`, `discountPercent`, `discountAmount` of a line, the
 * line `subtotal`) are left out on purpose: the document has nothing to read for them.
 *
 * Consumed exclusively by `BusinessPartnerPortalExtractionFieldFixedSeeder`. `code` is the Aurora
 * (persisted) name of the field, typed as a key of the create input of the header or the position,
 * so a name that is not an Aurora field does not compile. `context` starts empty: the owner writes
 * it from the panel.
 *
 * Every id is a FIXED LITERAL: `uuidv5` of `businessPartnerPortal.extractionField.<SCOPE>.<code>`
 * under the project namespace `3eb6ecd7-2f06-4d41-934c-3f813c96982a`, the convention of the
 * payment-method catalog seed. Computed once with a throwaway script and pasted here.
 *
 * @rule BR-BPP-EXTRACTION-FIELD-001
 */
import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
  type BusinessPartnerPortalCreateExtractionFieldInput,
  type BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  type BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
} from '@api/graphql.js';

type FixedRow<
  Scope extends BusinessPartnerPortalExtractionFieldScopeEnum,
  Code extends string,
> = Omit<
  BusinessPartnerPortalCreateExtractionFieldInput,
  'scope' | 'code' | 'origin' | 'context'
> & {
  scope: Scope;
  code: Code;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED;
  context: null;
};

export type BusinessPartnerPortalExtractionFieldFixedSeed =
  | FixedRow<
      BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      keyof BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput & string
    >
  | FixedRow<
      BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      keyof BusinessPartnerPortalCreatePurchaseInvoicePositionInput & string
    >;

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED: readonly BusinessPartnerPortalExtractionFieldFixedSeed[] =
  [
    {
      id: '816a36d1-c653-5c83-9488-940d04a12e8a',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierLegalName',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'd01111e3-50be-50da-82d2-32ae186fc30d',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierTin',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'cfb89932-bb7b-5df8-a991-5e7a551a4b42',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierAddressLine1',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'c2b1fdf3-0e0e-57af-945f-2257ea308908',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierAddressLine2',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'f07600fe-037d-5de0-aca2-a2bfc91719bf',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierCity',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'a4fa2f50-8699-5288-a406-f04eb1c80005',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierPostalCode',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '69990526-2e47-58ff-886c-0b639e6aa55c',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierProvince',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'b1bf3eba-0f4c-5a66-b740-7ceeb2478629',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierCountryCode',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'e7b95259-d6e3-5591-9ce5-625cddc9d12f',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'legalEntityTin',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '6a56ba7e-3def-5543-987a-dc4952d18daf',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierInvoiceNumber',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '21bb7af0-34b0-5de0-81f5-48e34aedb7a0',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'originalSupplierInvoiceNumber',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '00bbbfb4-6283-511c-8e6a-3601769bdd05',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'invoiceDate',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '7205edcc-fc9c-5848-a33f-f072ad4db99f',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'dueDate',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '073486f6-aedd-5e5b-acee-23e6d9a3b0b0',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'currencyCode',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '02561ffc-4b5c-51a9-8db9-3252a901f11c',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'subtotal',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '5e9ad2fd-2a32-5948-b6ae-faa3ff47e3fc',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'taxAmount',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '4e3e759c-0fc4-5064-bd4e-0f42574867f4',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'totalAmount',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: 'fc442d77-8bb5-5b2a-81bd-bb458b6bb421',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'description',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '47b47c40-c6d8-556c-bd8a-91647158b695',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'quantity',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '1305d271-1c71-5aca-9302-013ad605427b',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'unitPrice',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
    {
      id: '4e5cc8b8-4c0d-5584-92bb-f70f29ff27c5',
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'positionTotal',
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      context: null,
    },
  ];
