import {
  BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE,
  businessPartnerPortalSupplierInvoiceNumberKey,
} from './business-partner-portal-supplier-invoice-number-key.function.js';

describe('businessPartnerPortalSupplierInvoiceNumberKey', () => {
  it('compares regardless of case', () => {
    expect(businessPartnerPortalSupplierInvoiceNumberKey('fa-2026/0042')).toBe(
      businessPartnerPortalSupplierInvoiceNumberKey('FA-2026/0042'),
    );
    expect(businessPartnerPortalSupplierInvoiceNumberKey('fa-2026/0042')).toBe('FA-2026/0042');
  });

  it('removes leading, trailing and internal whitespace, tabs and non-breaking spaces included', () => {
    expect(businessPartnerPortalSupplierInvoiceNumberKey('  FA 2026 / 0042  ')).toBe('FA2026/0042');
    expect(businessPartnerPortalSupplierInvoiceNumberKey('FA\t2026\u00a0/\n0042')).toBe(
      'FA2026/0042',
    );
    expect(businessPartnerPortalSupplierInvoiceNumberKey('FA\r2026\f/\v0042')).toBe('FA2026/0042');
  });

  it('keeps every other character: punctuation still tells two numbers apart', () => {
    expect(businessPartnerPortalSupplierInvoiceNumberKey('A-1')).not.toBe(
      businessPartnerPortalSupplierInvoiceNumberKey('A1'),
    );
  });

  it('returns an empty key when there is nothing to compare', () => {
    expect(businessPartnerPortalSupplierInvoiceNumberKey(null)).toBe('');
    expect(businessPartnerPortalSupplierInvoiceNumberKey(undefined)).toBe('');
    expect(businessPartnerPortalSupplierInvoiceNumberKey('  \t ')).toBe('');
  });

  it('exposes the whitespace class the SQL side of the comparison reuses', () => {
    expect(
      'a b\tc\u00a0d'.replace(
        new RegExp(BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE, 'g'),
        '',
      ),
    ).toBe('abcd');
  });
});
