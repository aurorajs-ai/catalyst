import { BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum as Issue } from '@api/graphql.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE as STATE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export type BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode = Issue;

// The only codes the portal writes into `issues`: the column holds plain strings, so the generated
// enum is what keeps a typo from reaching it.
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE = {
  SUPPLIER_TIN_MISMATCH: Issue.SUPPLIER_TIN_MISMATCH,
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY: Issue.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
  SEVERAL_SUPPLIERS: Issue.SEVERAL_SUPPLIERS,
  REQUIRED_FIELDS_MISSING: Issue.REQUIRED_FIELDS_MISSING,
  TAX_ERROR: Issue.TAX_ERROR,
  DOUBTFUL_DOCUMENT: Issue.DOUBTFUL_DOCUMENT,
  EXTRACTION_FAILED: Issue.EXTRACTION_FAILED,
  EXTENDING_FAILED: Issue.EXTENDING_FAILED,
  RULE_REVIEW: Issue.RULE_REVIEW,
  WITHOUT_SUPPLIER: Issue.WITHOUT_SUPPLIER,
  DUPLICATED: Issue.DUPLICATED,
  HELD: Issue.HELD,
  ARCHIVE_FAILED: Issue.ARCHIVE_FAILED,
  TIMEOUT: Issue.TIMEOUT,
  SEND_ERP_ERROR: Issue.SEND_ERP_ERROR,
} as const;

// Each issue belongs to one state: an invoice never holds issues of two home states at once.
// Keyed by the generated enum, so a code added to the YAML fails to compile until it gets one.
/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-051
 */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE_HOME_STATE = {
  [Issue.SUPPLIER_TIN_MISMATCH]: STATE.IN_REVIEW,
  [Issue.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY]: STATE.IN_REVIEW,
  [Issue.SEVERAL_SUPPLIERS]: STATE.IN_REVIEW,
  [Issue.REQUIRED_FIELDS_MISSING]: STATE.IN_REVIEW,
  [Issue.TAX_ERROR]: STATE.IN_REVIEW,
  [Issue.DOUBTFUL_DOCUMENT]: STATE.IN_REVIEW,
  [Issue.EXTRACTION_FAILED]: STATE.IN_REVIEW,
  [Issue.EXTENDING_FAILED]: STATE.IN_REVIEW,
  [Issue.RULE_REVIEW]: STATE.IN_REVIEW,
  [Issue.WITHOUT_SUPPLIER]: STATE.IN_REVIEW,
  [Issue.DUPLICATED]: STATE.IN_REVIEW,
  [Issue.HELD]: STATE.BLOCKED,
  [Issue.ARCHIVE_FAILED]: STATE.SENT,
  [Issue.TIMEOUT]: STATE.ERROR,
  [Issue.SEND_ERP_ERROR]: STATE.ERROR,
} as const satisfies Record<
  Issue,
  typeof STATE.IN_REVIEW | typeof STATE.BLOCKED | typeof STATE.SENT | typeof STATE.ERROR
>;
