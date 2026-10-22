import type { BusinessPartnerPortalPurchaseInvoiceArchivePayload } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService } from './business-partner-portal-purchase-invoice-archiver-empty.service.js';

const payload: BusinessPartnerPortalPurchaseInvoiceArchivePayload = {
  invoiceId: 'inv-1',
  invoiceDate: '2026-10-15',
  supplierInvoiceNumber: 'F-1',
  supplierExternalId: 'S-1',
  legalEntityId: 'le-1',
  legalEntityExternalId: '1000',
  paymentMethodCode: null,
  file: {
    content: Buffer.from('pdf'),
    originFilename: 'f.pdf',
    extension: 'pdf',
    mimetype: 'application/pdf',
  },
};

describe('BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService', () => {
  const service = new BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService();

  it('declares the archive disabled', () => {
    expect(service.isEnabled).toBe(false);
  });

  it('refuses an archive call: the portal never calls it while the archive is disabled', async () => {
    await expect(service.archive(payload)).rejects.toThrow(/disabled/i);
  });

  it('answers a connection test with a failure that says the archive is disabled', async () => {
    await expect(service.testConnection('le-1')).resolves.toEqual({
      success: false,
      errorCode: 'ARCHIVING_DISABLED',
    });
  });
});
