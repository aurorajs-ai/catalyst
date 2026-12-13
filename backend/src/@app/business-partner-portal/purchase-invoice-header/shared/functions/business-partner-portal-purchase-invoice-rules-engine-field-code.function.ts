import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';

const linePrefix = (scope: BusinessPartnerPortalExtractionFieldScopeEnum): string =>
  scope === BusinessPartnerPortalExtractionFieldScopeEnum.LINE ? 'LINE_' : '';

/** `supplierAddressLine1` becomes `SUPPLIER_ADDRESS_LINE1`: `_` before every upper-case letter. */
const upperSnake = (camelCase: string): string =>
  camelCase.replaceAll(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase();

/**
 * Rules-engine code of the value field of a custom field definition: `CF_<key>` for the header,
 * `LINE_CF_<key>` for the line. The key goes in verbatim, because upper-casing it would merge
 * `Locator` with `locator`, two distinct immutable keys.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-087
 */
export function businessPartnerPortalPurchaseInvoiceCustomValueFieldCode(
  scope: BusinessPartnerPortalExtractionFieldScopeEnum,
  key: string,
): string {
  return `${linePrefix(scope)}CF_${key}`;
}

/**
 * Rules-engine code of the discrepancy field of one extraction dictionary field. A FIXED field
 * goes in upper snake case (`DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`); a
 * CUSTOM one by its key verbatim (`DISCREPANCY_CF_<key>`, `DISCREPANCY_LINE_CF_<key>`), so the
 * prefixes keep a custom key equal to a fixed code apart from it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-087
 */
export function businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode(
  scope: BusinessPartnerPortalExtractionFieldScopeEnum,
  origin: BusinessPartnerPortalExtractionFieldOriginEnum,
  code: string,
): string {
  return origin === BusinessPartnerPortalExtractionFieldOriginEnum.CUSTOM
    ? `DISCREPANCY_${businessPartnerPortalPurchaseInvoiceCustomValueFieldCode(scope, code)}`
    : `DISCREPANCY_${linePrefix(scope)}${upperSnake(code)}`;
}
