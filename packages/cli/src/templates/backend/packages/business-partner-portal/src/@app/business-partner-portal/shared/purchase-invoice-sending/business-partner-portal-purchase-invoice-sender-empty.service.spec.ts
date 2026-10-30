import type {
  BusinessPartnerPortalPurchaseInvoiceSendPayload,
  IBusinessPartnerPortalPurchaseInvoiceSender,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { BusinessPartnerPortalPurchaseInvoiceSenderEmptyService } from './business-partner-portal-purchase-invoice-sender-empty.service.js';

const invoice = (id: string): BusinessPartnerPortalPurchaseInvoiceSendPayload => ({
  id,
  supplierInvoiceNumber: 'F-1',
  originalSupplierInvoiceNumber: null,
  invoiceDate: '2026-10-15',
  totalAmount: 110,
  supplierTin: null,
  supplierLegalName: null,
  legalEntityLegalName: null,
  legalEntityTin: null,
  supplier: { externalId: null },
  legalEntity: { externalId: null, addressLine1: null, city: null },
  positions: [],
  taxBreakdowns: [],
});

describe('BusinessPartnerPortalPurchaseInvoiceSenderEmptyService', () => {
  // Typed as the port: callers reach the adapter through it, with the invoice as argument.
  const service: IBusinessPartnerPortalPurchaseInvoiceSender =
    new BusinessPartnerPortalPurchaseInvoiceSenderEmptyService();

  it('acknowledges with a uuid external id', async () => {
    const { externalId } = await service.send(invoice('inv-1'));

    expect(externalId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it('returns a different acknowledgement on every call, even for the same invoice', async () => {
    const first = await service.send(invoice('inv-1'));
    const second = await service.send(invoice('inv-1'));

    expect(first.externalId).not.toBe(second.externalId);
  });
});
