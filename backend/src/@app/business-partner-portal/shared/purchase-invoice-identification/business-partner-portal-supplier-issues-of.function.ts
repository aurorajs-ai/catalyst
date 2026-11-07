// Leaf path, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in index.ts.
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE,
  type BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

/**
 * The supplier issues an identification outcome implies: the single source of the mapping, shared
 * by the verdict (which sets them on every run) and the routing of a doubtful invoice.
 * `SUPPLIER_TIN_MISMATCH` is derived from `tinMismatch`, not from the status, so it also appears
 * next to `SEVERAL_SUPPLIERS`.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-062
 */
export function businessPartnerPortalSupplierIssuesOf(
  supplier: BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['supplier'],
): BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[] {
  const issues: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[] = [];

  if (supplier.status === 'NOT_FOUND') issues.push(ISSUE.WITHOUT_SUPPLIER);
  if (supplier.status === 'SEVERAL') issues.push(ISSUE.SEVERAL_SUPPLIERS);
  if (supplier.tinMismatch) issues.push(ISSUE.SUPPLIER_TIN_MISMATCH);

  return issues;
}
