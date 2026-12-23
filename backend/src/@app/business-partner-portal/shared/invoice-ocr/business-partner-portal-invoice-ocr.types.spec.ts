import type {
  BusinessPartnerPortalInvoiceOcrClassification,
  BusinessPartnerPortalInvoiceOcrExtraField,
  BusinessPartnerPortalInvoiceOcrHeader,
  BusinessPartnerPortalInvoiceOcrLine,
  BusinessPartnerPortalInvoiceOcrReading,
  BusinessPartnerPortalInvoiceOcrResult,
  BusinessPartnerPortalInvoiceOcrTax,
} from './business-partner-portal-invoice-ocr.types.js';

// Compile-time contract of the OCR port: it has no confidence and no tables. The assertions are
// checked by `tsc`, not at runtime (`expectTypeOf` is a no-op under `vitest run`).
describe('invoice OCR port types', () => {
  it('carries no confidence and no tables', () => {
    expectTypeOf<BusinessPartnerPortalInvoiceOcrHeader>().not.toHaveProperty('confidence');
    expectTypeOf<BusinessPartnerPortalInvoiceOcrLine>().not.toHaveProperty('confidence');
    expectTypeOf<BusinessPartnerPortalInvoiceOcrTax>().not.toHaveProperty('confidence');
    expectTypeOf<BusinessPartnerPortalInvoiceOcrExtraField>().not.toHaveProperty('confidence');
    expectTypeOf<BusinessPartnerPortalInvoiceOcrClassification>().not.toHaveProperty('confidence');
    expectTypeOf<BusinessPartnerPortalInvoiceOcrResult>().not.toHaveProperty('tables');
  });

  it('classifies with isInvoice, needsReview and reviewReason', () => {
    expectTypeOf<BusinessPartnerPortalInvoiceOcrClassification>().toEqualTypeOf<{
      isInvoice: boolean;
      needsReview: boolean;
      reviewReason: string | null;
    }>();
  });

  it('records which agent version read the document, in which run and with which model', () => {
    expectTypeOf<BusinessPartnerPortalInvoiceOcrReading>().toEqualTypeOf<{
      agent: string;
      version: string;
      runId: string;
      model: string;
    }>();
    expectTypeOf<
      BusinessPartnerPortalInvoiceOcrResult['reading']
    >().toEqualTypeOf<BusinessPartnerPortalInvoiceOcrReading>();
  });

  it('reads an extra field as a name and a value', () => {
    expectTypeOf<BusinessPartnerPortalInvoiceOcrExtraField>().toEqualTypeOf<{
      name: string;
      value: string;
    }>();
  });
});
