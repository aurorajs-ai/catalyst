import type { BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode } from '../services/business-partner-portal-purchase-invoice-header-issue.types.js';

/**
 * What one check of the flow says about the issues it owns: `set` are the ones it found on the
 * invoice, `clear` the ones it owns and did not find. A check that could not run says nothing.
 */
export interface BusinessPartnerPortalPurchaseInvoiceIssueChange {
  set: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[];
  clear: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[];
}

/**
 * The issues of an invoice after its checks ran: the current ones, minus every code a check owns,
 * plus every code a check found. An issue no check owns in this pass stays as it is.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 */
export function businessPartnerPortalApplyPurchaseInvoiceIssueChanges(
  current: readonly string[],
  changes: readonly BusinessPartnerPortalPurchaseInvoiceIssueChange[],
): string[] {
  const owned = new Set<string>(changes.flatMap(({ set, clear }) => [...set, ...clear]));

  return [
    ...new Set([
      ...current.filter((code) => !owned.has(code)),
      ...changes.flatMap(({ set }) => set),
    ]),
  ];
}
