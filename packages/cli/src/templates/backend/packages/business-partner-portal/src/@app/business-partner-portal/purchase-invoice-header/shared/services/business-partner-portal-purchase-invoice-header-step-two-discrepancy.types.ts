import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';

/**
 * One field of the last step 2 run whose read differs from the OCR, as stored in the
 * `stepTwoDiscrepancies` column: no values (they stay in the `EXTRACTION_STEP_TWO_FIELDS_READ`
 * trace), `positionId` null for a header field.
 */
export interface BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  positionId: string | null;
}
