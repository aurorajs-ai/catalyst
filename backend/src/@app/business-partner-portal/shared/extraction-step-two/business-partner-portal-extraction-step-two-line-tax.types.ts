import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import type { BusinessPartnerPortalPrintedInvoiceFigures } from './business-partner-portal-read-printed-invoice-figures.function.js';

/** The tax rows a stored position carries now; a position carries at most one. */
export interface BusinessPartnerPortalExtractionStepTwoPositionTaxes {
  positionId: string;
  taxes: { id: string; percentage: number | null }[];
}

/** The tolerances of the legal entity the document belongs to. */
export interface BusinessPartnerPortalExtractionStepTwoTolerances {
  /** Largest difference between a summary row base and what the lines add up to for that rate. */
  rowAmountTolerance: number;
  /** Largest difference between base + tax and the printed total. */
  totalAmountTolerance: number;
}

/**
 * What validating the line tax corrections of a doubt review needs, all read from persisted data.
 * `catalog` is null when the invoice has no supplier or the supplier has no billing address;
 * `printed` is null when `ocrData` does not have the expected shape.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
export interface BusinessPartnerPortalExtractionStepTwoLineTaxContext {
  catalog: BusinessPartnerPortalPurchaseTax[] | null;
  printed: BusinessPartnerPortalPrintedInvoiceFigures | null;
  tolerances: BusinessPartnerPortalExtractionStepTwoTolerances;
  positionTaxes: BusinessPartnerPortalExtractionStepTwoPositionTaxes[];
}

/**
 * What an applied set writes on one position, resolved by the worker: the new amount columns (null
 * when they do not change) and the tax change with the ids of the tax rows the position has now.
 */
export interface BusinessPartnerPortalExtractionStepTwoLineTaxWrite {
  positionId: string;
  positionNumber: number;
  tax: { from: number | null; to: number | null } | null;
  columns: {
    unitPrice: number;
    subtotal: number;
    discountAmount: number;
    discountPercent: number;
    positionTotal: number;
  } | null;
  /**
   * The amount the tax row ends with (resulting position total x resulting percentage); null when
   * the position ends without a tax.
   */
  taxAmount: number | null;
  taxRowIds: string[];
}

/**
 * A tax breakdown row an accepted removal deletes, resolved by the worker: its id, its number, the
 * values it had and the evidence the review gave. Only the id is written; the rest goes to the trace.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
export interface BusinessPartnerPortalExtractionStepTwoTaxBreakdownRemoval {
  breakdownId: string;
  breakdownNumber: number;
  evidence: string;
  /** `percentage`, `base` and `amount` as stored. */
  values: Record<string, unknown>;
}
