import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED } from '../../../extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.js';
import {
  businessPartnerPortalPurchaseInvoiceCustomValueFieldCode as valueCode,
  businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode as discrepancyCode,
} from './business-partner-portal-purchase-invoice-rules-engine-field-code.function.js';

describe('businessPartnerPortalPurchaseInvoiceCustomValueFieldCode', () => {
  it('prefixes a header custom key with CF_', () => {
    expect(valueCode(Scope.HEADER, 'agencyCode')).toBe('CF_agencyCode');
  });

  it('prefixes a line custom key with LINE_CF_', () => {
    expect(valueCode(Scope.LINE, 'locator')).toBe('LINE_CF_locator');
  });

  it('keeps the key verbatim, so keys that differ only in case are two codes', () => {
    expect(valueCode(Scope.LINE, 'Locator')).toBe('LINE_CF_Locator');
    expect(valueCode(Scope.LINE, 'Locator')).not.toBe(valueCode(Scope.LINE, 'locator'));
  });
});

describe('businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode', () => {
  it('builds the four families', () => {
    expect(discrepancyCode(Scope.HEADER, Origin.FIXED, 'supplierInvoiceNumber')).toBe(
      'DISCREPANCY_SUPPLIER_INVOICE_NUMBER',
    );
    expect(discrepancyCode(Scope.LINE, Origin.FIXED, 'quantity')).toBe(
      'DISCREPANCY_LINE_QUANTITY',
    );
    expect(discrepancyCode(Scope.HEADER, Origin.CUSTOM, 'agencyCode')).toBe(
      'DISCREPANCY_CF_agencyCode',
    );
    expect(discrepancyCode(Scope.LINE, Origin.CUSTOM, 'locator')).toBe(
      'DISCREPANCY_LINE_CF_locator',
    );
  });

  it('keeps a digit attached to its word in a FIXED code', () => {
    expect(discrepancyCode(Scope.HEADER, Origin.FIXED, 'supplierAddressLine1')).toBe(
      'DISCREPANCY_SUPPLIER_ADDRESS_LINE1',
    );
  });

  it('never normalises a CUSTOM key', () => {
    expect(discrepancyCode(Scope.LINE, Origin.CUSTOM, 'Locator')).toBe(
      'DISCREPANCY_LINE_CF_Locator',
    );
    expect(discrepancyCode(Scope.LINE, Origin.CUSTOM, 'locator')).not.toBe(
      discrepancyCode(Scope.LINE, Origin.CUSTOM, 'Locator'),
    );
  });

  it('keeps a CUSTOM key equal to a FIXED code apart from it', () => {
    expect(discrepancyCode(Scope.HEADER, Origin.CUSTOM, 'quantity')).not.toBe(
      discrepancyCode(Scope.HEADER, Origin.FIXED, 'quantity'),
    );
  });

  it('turns every code of the FIXED seed into a distinct UPPER_SNAKE code', () => {
    const codes = BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED.map((row) =>
      discrepancyCode(row.scope, row.origin, row.code),
    );

    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toHaveLength(20);

    for (const code of codes) {
      expect(code).toMatch(/^DISCREPANCY_(LINE_)?[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/);
    }
  });

  it('fits the 128-character catalog column with a 64-character key', () => {
    expect(discrepancyCode(Scope.LINE, Origin.CUSTOM, 'k'.repeat(64)).length).toBe(84);
  });
});
