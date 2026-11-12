import type { BusinessPartnerPortalDoubtReason } from '../extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND,
  type BusinessPartnerPortalInvoiceOcrClassification,
  type BusinessPartnerPortalInvoiceOcrHeader,
  type BusinessPartnerPortalInvoiceOcrTax,
} from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';

// Largest |base + tax - total| that still counts as reconciled.
const TOTALS_TOLERANCE = 0.01;

export interface BusinessPartnerPortalExtractionDoubtInput {
  classification: BusinessPartnerPortalInvoiceOcrClassification;
  header: Pick<
    BusinessPartnerPortalInvoiceOcrHeader,
    'invoiceNumber' | 'invoiceDate' | 'subtotal' | 'totalTax' | 'total'
  >;
  taxes: Pick<BusinessPartnerPortalInvoiceOcrTax, 'kind' | 'taxableAmount'>[];
}

/**
 * Whether the step 1 reading of an invoice is doubtful: the model asked for review, a key field
 * (number, date, total) is missing, or |base + tax - total| exceeds one cent. The base is the sum
 * of the taxable amounts of the `TAX` rows of the read breakdown (withholding and surcharge rows
 * repeat that base), or the read subtotal when no `TAX` row carries a base;
 * a tax or base that was not read counts as 0. No confidence is involved.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-027
 */
export function businessPartnerPortalAssessExtractionDoubt({
  classification,
  header,
  taxes,
}: BusinessPartnerPortalExtractionDoubtInput): {
  isDoubtful: boolean;
  reasons: BusinessPartnerPortalDoubtReason[];
} {
  const reasons: BusinessPartnerPortalDoubtReason[] = [];

  if (classification.needsReview) {
    reasons.push({ code: 'MODEL_NEEDS_REVIEW', reviewReason: classification.reviewReason });
  }

  if (header.invoiceNumber === null || header.invoiceNumber.trim() === '') {
    reasons.push({ code: 'KEY_FIELD_MISSING', field: 'supplierInvoiceNumber' });
  }
  if (header.invoiceDate === null) {
    reasons.push({ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' });
  }
  if (header.total === null) {
    reasons.push({ code: 'KEY_FIELD_MISSING', field: 'totalAmount' });
  } else {
    // A withholding or surcharge row repeats the base of its tax row: only TAX rows add to the base.
    const rowBases = taxes
      .filter((tax) => tax.kind === BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND.TAX)
      .map((tax) => tax.taxableAmount)
      .filter((base): base is number => base !== null);
    const taxBase = rowBases.length > 0 ? sum(rowBases) : (header.subtotal ?? 0);
    const taxAmount = header.totalTax ?? 0;
    // Rounded to 6 decimals first so binary noise (121.01 - 121 = 0.0100000000000051) is not a doubt.
    const difference = Math.round(Math.abs(taxBase + taxAmount - header.total) * 1e6) / 1e6;

    if (difference > TOTALS_TOLERANCE) {
      reasons.push({
        code: 'TOTALS_MISMATCH',
        taxBase: round2(taxBase),
        taxAmount,
        total: header.total,
      });
    }
  }

  return { isDoubtful: reasons.length > 0, reasons };
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

const round2 = (value: number): number => Math.round(value * 100) / 100;
