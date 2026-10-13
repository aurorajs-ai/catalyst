// The linked document ROW is deleted with the same options (transaction) as the invoice; storage is
// the caller's job, after its commit.
import {
  BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  BusinessPartnerPortalFindSupplierDocumentService,
} from '@app/business-partner-portal/supplier-document/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '../../infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from './business-partner-portal-delete-purchase-invoice-header-by-id.service.js';

describe('BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService', () => {
  const invoiceId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const documentId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';
  const tx = { marker: 'TX' };
  const handlerMeta = { repositoryOptions: { transaction: tx } } as never;
  const descriptor = { supplierDocumentId: documentId, file: { filename: 'a.pdf' } };

  let calls: string[];
  const repository = { findById: vi.fn(), deleteById: vi.fn() };
  const findDocument = { main: vi.fn() };
  const deleteDocument = { deleteRow: vi.fn() };
  let service: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService;

  beforeEach(async () => {
    vi.clearAllMocks();
    calls = [];
    repository.findById.mockResolvedValue({ id: invoiceId });
    repository.deleteById.mockImplementation(async () => {
      calls.push('invoice');
    });
    findDocument.main.mockResolvedValue({ id: documentId });
    deleteDocument.deleteRow.mockImplementation(async () => {
      calls.push('document');
      return descriptor;
    });
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
          useValue: repository,
        },
        { provide: BusinessPartnerPortalFindSupplierDocumentService, useValue: findDocument },
        {
          provide: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
          useValue: deleteDocument,
        },
      ],
    }).compile();
    service = moduleRef.get(BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService);
  });

  it('deletes the linked document row with the same options as the invoice and returns its descriptor', async () => {
    const result = await service.main(invoiceId, undefined, handlerMeta);

    expect(findDocument.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
      undefined,
      handlerMeta,
    );
    expect(deleteDocument.deleteRow).toHaveBeenCalledWith(documentId, undefined, handlerMeta);
    expect(repository.deleteById).toHaveBeenCalledWith(
      invoiceId,
      expect.objectContaining({ deleteOptions: (handlerMeta as any).repositoryOptions }),
    );
    expect(calls).toEqual(['document', 'invoice']);
    expect(result).toBe(descriptor);
  });

  it('deletes an invoice without a linked document exactly as before', async () => {
    findDocument.main.mockResolvedValue(null);

    const result = await service.main(invoiceId, undefined, handlerMeta);

    expect(deleteDocument.deleteRow).not.toHaveBeenCalled();
    expect(repository.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toBeUndefined();
  });

  it('propagates a failing document delete without deleting the invoice', async () => {
    deleteDocument.deleteRow.mockRejectedValue(new Error('doc refused'));

    await expect(service.main(invoiceId, undefined, handlerMeta)).rejects.toThrow('doc refused');
    expect(repository.deleteById).not.toHaveBeenCalled();
  });
});
