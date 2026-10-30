import type { BusinessPartnerPortalInvoiceOcrClassification } from '@app/business-partner-portal/shared/index.js';

import type { BusinessPartnerPortalAzureDocument } from '../types/index.js';

// Measured against 8 real documents: the document-level type/confidence is 'invoice'/1 even
// for non-invoices, while these three fields split invoices from non-invoices without error.
const INVOICE_KEY_FIELDS = ['InvoiceId', 'InvoiceTotal', 'InvoiceDate'] as const;

export function businessPartnerPortalAzureClassifyInvoice(
  document: BusinessPartnerPortalAzureDocument | undefined,
): BusinessPartnerPortalInvoiceOcrClassification {
  const confidences: number[] = [];

  for (const fieldName of INVOICE_KEY_FIELDS) {
    const field = document?.fields?.[fieldName];
    if (!field || typeof field.content !== 'string' || field.content.trim().length === 0) {
      return { isInvoice: false, confidence: 0 };
    }
    confidences.push(field.confidence ?? 0);
  }

  return { isInvoice: true, confidence: Math.min(...confidences) };
}
