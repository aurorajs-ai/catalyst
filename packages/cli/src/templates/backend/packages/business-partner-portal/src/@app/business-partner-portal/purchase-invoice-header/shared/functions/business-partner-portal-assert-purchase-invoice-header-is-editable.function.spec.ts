import { ConflictException } from '@nestjs/common';
import { businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable } from './business-partner-portal-assert-purchase-invoice-header-is-editable.function.js';

const invoiceIn = (categoryCode: string) => ({
  invoiceNumber: 'PINV-2026-0001',
  state: { category: { code: categoryCode } },
});

describe('businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable', () => {
  it.each(['ENTRY', 'WAITING', 'READY_TO_SEND', 'SENT', 'ARCHIVED'])(
    'rejects an invoice whose state category is %s',
    (categoryCode) => {
      expect(() =>
        businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(invoiceIn(categoryCode)),
      ).toThrow(ConflictException);
    },
  );

  it('carries the translation key and the invoice number so the client can render the reason', () => {
    try {
      businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(invoiceIn('SENT'));
      expect.unreachable('the guard must throw');
    } catch (error) {
      // The Apollo driver only keeps `originalError` when the body carries `statusCode`.
      expect((error as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'business-partner-portal.error.purchaseInvoiceNotEditable',
        params: { invoiceNumber: 'PINV-2026-0001' },
      });
    }
  });

  it.each(['REVIEW', 'ERROR'])('accepts an invoice whose state category is %s', (categoryCode) => {
    expect(() =>
      businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(invoiceIn(categoryCode)),
    ).not.toThrow();
  });

  it('rejects an invoice whose state category was not loaded, so a lock never opens by omission', () => {
    expect(() =>
      businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable({ invoiceNumber: 'PINV-1' }),
    ).toThrow(ConflictException);
  });
});
