import type { BusinessPartnerPortalAzureDocument } from '../types/index.js';
import { businessPartnerPortalAzureClassifyInvoice } from './business-partner-portal-azure-classify-invoice.function.js';

// Reduced Azure `documents[0]` objects: real shape, fictitious values.
const invoiceDocument = (overrides: {
  InvoiceId?: number;
  InvoiceTotal?: number;
  InvoiceDate?: number;
}): BusinessPartnerPortalAzureDocument => {
  const fields: NonNullable<BusinessPartnerPortalAzureDocument['fields']> = {};
  if (overrides.InvoiceId !== undefined) {
    fields.InvoiceId = {
      content: 'FCT-0001',
      valueString: 'FCT-0001',
      confidence: overrides.InvoiceId,
    };
  }
  if (overrides.InvoiceTotal !== undefined) {
    fields.InvoiceTotal = {
      content: '121,00',
      valueCurrency: { amount: 121, currencyCode: 'EUR' },
      confidence: overrides.InvoiceTotal,
    };
  }
  if (overrides.InvoiceDate !== undefined) {
    fields.InvoiceDate = {
      content: '01/02/2026',
      valueDate: '2026-02-01',
      confidence: overrides.InvoiceDate,
    };
  }
  return { fields };
};

describe('businessPartnerPortalAzureClassifyInvoice', () => {
  it('classifies as an invoice with the MINIMUM of the three confidences', () => {
    const document = invoiceDocument({ InvoiceId: 0.95, InvoiceTotal: 0.81, InvoiceDate: 0.93 });

    expect(businessPartnerPortalAzureClassifyInvoice(document)).toEqual({
      isInvoice: true,
      confidence: 0.81,
    });
  });

  it('does not classify a document of type invoice with confidence 1 and none of the key fields', () => {
    const document = {
      docType: 'invoice',
      confidence: 1,
      fields: {},
    } satisfies BusinessPartnerPortalAzureDocument & { docType: string; confidence: number };

    expect(businessPartnerPortalAzureClassifyInvoice(document)).toEqual({
      isInvoice: false,
      confidence: 0,
    });
  });

  it('does not classify a document without fields at all', () => {
    expect(businessPartnerPortalAzureClassifyInvoice({})).toEqual({
      isInvoice: false,
      confidence: 0,
    });
  });

  it('returns false and 0 when InvoiceDate is missing', () => {
    const document = invoiceDocument({ InvoiceId: 0.95, InvoiceTotal: 0.81 });

    expect(businessPartnerPortalAzureClassifyInvoice(document)).toEqual({
      isInvoice: false,
      confidence: 0,
    });
  });

  it('treats a key field present without content as absent', () => {
    const document = invoiceDocument({ InvoiceId: 0.95, InvoiceTotal: 0.81, InvoiceDate: 0.93 });
    delete document.fields!.InvoiceTotal!.content;

    expect(businessPartnerPortalAzureClassifyInvoice(document)).toEqual({
      isInvoice: false,
      confidence: 0,
    });
  });

  it('still classifies a low-confidence invoice: there is no threshold', () => {
    const document = invoiceDocument({ InvoiceId: 0.94, InvoiceTotal: 0.35, InvoiceDate: 0.95 });

    expect(businessPartnerPortalAzureClassifyInvoice(document)).toEqual({
      isInvoice: true,
      confidence: 0.35,
    });
  });

  it('returns false and 0 when the response has no document', () => {
    expect(businessPartnerPortalAzureClassifyInvoice(undefined)).toEqual({
      isInvoice: false,
      confidence: 0,
    });
  });
});
