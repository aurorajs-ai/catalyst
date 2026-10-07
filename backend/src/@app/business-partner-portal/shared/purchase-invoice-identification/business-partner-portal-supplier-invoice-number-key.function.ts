/**
 * Whitespace removed from a supplier invoice number before comparing: ASCII blanks plus the
 * non-breaking space. The duplicate check writes the same definition in SQL
 * (`regexp_replace(upper(supplier_invoice_number), <this pattern>, '', 'g')`) and a locale-dependent
 * class (`\s`, `[[:space:]]`) could make both sides disagree, so the class is explicit.
 */
export const BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE =
  '[ \\t\\n\\r\\f\\v\\u00a0]';

/**
 * Comparison key of the number a supplier printed on its invoice: upper-cased with all whitespace
 * removed (`fa 2026/42` and `FA2026/42` are the same number). Any other character is kept. An empty
 * key means there is no number to compare.
 */
export function businessPartnerPortalSupplierInvoiceNumberKey(
  supplierInvoiceNumber: string | null | undefined,
): string {
  return (supplierInvoiceNumber ?? '')
    .toUpperCase()
    .replace(new RegExp(BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE, 'g'), '');
}
