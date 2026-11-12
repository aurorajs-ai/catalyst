/**
 * Config keys for `business-partner-portal`, stored as `tools/key-value` records
 * (see `@app/business-partner-portal/business-partner-portal.seed.ts` → `keyValues`).
 */
export enum BusinessPartnerKeysEnum {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DISCARD_THRESHOLD = 'businessPartnerPortal.documentExtraction.discardThreshold',
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD = 'businessPartnerPortal.documentExtraction.doubtThreshold',
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL = 'businessPartnerPortal.documentExtraction.model',
  BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID = 'businessPartnerPortal.iamProvisioning.contactRoleId',
  BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID = 'businessPartnerPortal.iamProvisioning.oAuthClientId',
  BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID = 'businessPartnerPortal.iamProvisioning.parentTenantId',
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD = 'businessPartnerPortal.extractionStepTwo.confidenceThreshold',
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_MODEL = 'businessPartnerPortal.extractionStepTwo.model',
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE = 'businessPartnerPortal.extractionStepTwo.batchMode',
  BUSINESS_PARTNER_PORTAL_IDENTIFICATION_SUPPLIER_NAME_MATCH_THRESHOLD = 'businessPartnerPortal.identification.supplierNameMatch.threshold',
  BUSINESS_PARTNER_PORTAL_IDENTIFICATION_SUPPLIER_NAME_MATCH_MARGIN = 'businessPartnerPortal.identification.supplierNameMatch.margin',
  BUSINESS_PARTNER_PORTAL_PROCESSING_TIMEOUT_MINUTES = 'businessPartnerPortal.processing.timeoutMinutes',
}
