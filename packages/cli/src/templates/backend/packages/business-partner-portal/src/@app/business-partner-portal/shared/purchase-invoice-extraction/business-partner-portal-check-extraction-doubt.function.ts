import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_DOUBT_CODE as CODE,
  type BusinessPartnerPortalExtractionDoubtReason,
} from './business-partner-portal-extraction-doubt.types.js';

// The measured tolerance: subtotal + tax may differ from the total by one cent of rounding.
const TOLERANCE_CENTS = 1;

const toCents = (amount: number): number => Math.round(amount * 100);

const isBlank = (value: string | null): boolean => value === null || value.trim().length === 0;

/**
 * The doubt check of a read invoice: the reasons why a person must look at it, or an empty list.
 * Pure, and run on the step 1 result BEFORE the mapper fills missing amounts with 0, so a total
 * the model did not read is a reason instead of a silent zero. The arithmetic is in integer cents
 * so floating point noise never counts as a difference.
 */
export function businessPartnerPortalCheckExtractionDoubt(
  result: Pick<BusinessPartnerPortalInvoiceOcrResult, 'classification' | 'header'>,
): BusinessPartnerPortalExtractionDoubtReason[] {
  const { classification, header } = result;
  const reasons: BusinessPartnerPortalExtractionDoubtReason[] = [];

  if (classification.needsReview) {
    reasons.push({
      code: CODE.MODEL_REQUESTED_REVIEW,
      detail: { reviewReason: classification.reviewReason },
    });
  }

  if (isBlank(header.invoiceNumber)) {
    reasons.push({ code: CODE.MISSING_INVOICE_NUMBER, detail: {} });
  }

  if (isBlank(header.invoiceDate)) {
    reasons.push({ code: CODE.MISSING_INVOICE_DATE, detail: {} });
  }

  if (header.total === null) {
    reasons.push({ code: CODE.MISSING_TOTAL, detail: {} });
    return reasons;
  }

  // A null subtotal or tax counts as 0: an invoice with only a tax, or only a base, can still add up.
  const subtotal = header.subtotal ?? 0;
  const taxAmount = header.totalTax ?? 0;
  const differenceCents = toCents(subtotal) + toCents(taxAmount) - toCents(header.total);

  if (Math.abs(differenceCents) > TOLERANCE_CENTS) {
    reasons.push({
      code: CODE.TOTALS_DO_NOT_RECONCILE,
      detail: {
        subtotal,
        taxAmount,
        totalAmount: header.total,
        difference: differenceCents / 100,
      },
    });
  }

  return reasons;
}
