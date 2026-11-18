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
