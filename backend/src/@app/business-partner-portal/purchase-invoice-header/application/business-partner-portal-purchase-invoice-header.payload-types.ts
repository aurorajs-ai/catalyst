/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for BusinessPartnerPortalPurchaseInvoiceHeader — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BusinessPartnerPortalCreatePurchaseInvoiceHeaderPayload =
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput & {
    invoiceNumber?: string;
    stateId?: string;
    erpStatusId?: string;
    isDuplicateForced?: boolean;
    isDoubtResolved?: boolean;
    issues?: string[];
    stepTwoDiscrepancies?: any;
    extractedData?: any;
  };

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdPayload =
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput & {
    invoiceNumber?: string;
    stateId?: string;
    erpStatusId?: string;
    isDuplicateForced?: boolean;
    isDoubtResolved?: boolean;
    issues?: string[];
    stepTwoDiscrepancies?: any;
    extractedData?: any;
  };

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeadersPayload =
  BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput & {
    invoiceNumber?: string;
    stateId?: string;
    erpStatusId?: string;
    isDuplicateForced?: boolean;
    isDoubtResolved?: boolean;
    issues?: string[];
    stepTwoDiscrepancies?: any;
    extractedData?: any;
  };
