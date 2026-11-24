/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
  BusinessPartnerPortalUpdateSupplierDocumentsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for BusinessPartnerPortalSupplierDocument — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BusinessPartnerPortalCreateSupplierDocumentPayload =
  BusinessPartnerPortalCreateSupplierDocumentInput & {
    ocrData?: any;
  };

export type BusinessPartnerPortalUpdateSupplierDocumentByIdPayload =
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput & {
    ocrData?: any;
  };

export type BusinessPartnerPortalUpdateSupplierDocumentsPayload =
  BusinessPartnerPortalUpdateSupplierDocumentsInput & {
    ocrData?: any;
  };
