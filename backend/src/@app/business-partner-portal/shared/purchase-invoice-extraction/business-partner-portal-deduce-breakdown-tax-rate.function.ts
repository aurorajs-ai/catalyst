import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import type { BusinessPartnerPortalInvoiceOcrTax } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import {
  businessPartnerPortalSelectTerritorialTaxes,
  WITHHOLDING_CATEGORIES,
} from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.js';
import { businessPartnerPortalRoundAmount as round } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

export interface BusinessPartnerPortalReadDeducibleBreakdownInput {
  /** The tax breakdown rows as the OCR read them. */
  taxes: BusinessPartnerPortalInvoiceOcrTax[];
  /** The subtotal read from the footer; null when the OCR did not read it. */
  subtotal: number | null;
  /** The total read from the footer; null when the OCR did not read it. */
  total: number | null;
  /** Largest difference between two sums that still counts as equal. */
  tolerance: number;
}

/** The figures read from a breakdown whose percentage can be deduced: the data of its trace. */
export interface BusinessPartnerPortalDeducibleBreakdown {
  subtotal: number;
  taxAmount: number;
  total: number;
  tolerance: number;
}

/** The deduced percentage and the figures it was deduced from: the data of its trace. */
export interface BusinessPartnerPortalDeducedBreakdownTaxRate extends BusinessPartnerPortalDeducibleBreakdown {
  percentage: number;
}

/**
 * First half of the deduction, with no catalog needed: the breakdown has exactly one row, without
 * percentage and without base but with its tax amount; the subtotal and the total are read, the
 * subtotal is not zero, and `subtotal + tax amount` equal the total within the tolerance. The
 * caller reads the tax catalog only when this returns the figures, so an ordinary invoice never
 * pays for that read.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-016
 */
export function businessPartnerPortalReadDeducibleBreakdown({
  taxes,
  subtotal,
  total,
  tolerance,
}: BusinessPartnerPortalReadDeducibleBreakdownInput): BusinessPartnerPortalDeducibleBreakdown | null {
  if (taxes.length !== 1) return null;

  const [{ rate, taxableAmount, taxAmount }] = taxes;

  if (rate !== null || taxableAmount !== null || taxAmount === null) return null;
  if (subtotal === null || total === null || subtotal === 0) return null;
  if (Math.abs(round(subtotal + taxAmount - total)) > tolerance) return null;

  return { subtotal, taxAmount, total, tolerance };
}

/**
 * Second half: the percentage of the one catalog tax that gives the read tax amount. A tax matches
 * when `round(subtotal x percentage / 100)` is within the row tolerance of the tax amount read
 * (a row check, so the row tolerance of the legal entity, not the total one; the tax amount is
 * rounded to cents, so dividing it back would drift the percentage on a small
 * subtotal). Only taxes that add to the total take part, so withholdings are excluded; the
 * territorial selection is the one of the tax validation (the region of the legal entity wins over
 * the national taxes).
 * Anything but exactly one match deduces nothing (null): an invoice with two rates read as one row
 * has a blended rate no catalog tax gives. The deduced percentage is the catalog's, not a ratio.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-016
 */
export function businessPartnerPortalDeduceBreakdownTaxRate(
  breakdown: BusinessPartnerPortalDeducibleBreakdown,
  context: {
    catalog: BusinessPartnerPortalPurchaseTax[];
    administrativeAreaLevel1Id: string | null;
    /** The `rowAmountTolerance` of the legal entity. */
    rowTolerance: number;
  },
): BusinessPartnerPortalDeducedBreakdownTaxRate | null {
  const { subtotal, taxAmount } = breakdown;
  const matching = context.catalog.filter(
    (tax) =>
      !WITHHOLDING_CATEGORIES.has(tax.category) &&
      Math.abs(round(round((subtotal * tax.percentage) / 100) - taxAmount)) <= context.rowTolerance,
  );
  const territorial = businessPartnerPortalSelectTerritorialTaxes(
    matching,
    context.administrativeAreaLevel1Id,
  );
  if (territorial.length !== 1) return null;

  return { ...breakdown, percentage: territorial[0].percentage };
}
