// The linked document ROW and the invoice's dependents (lines, line taxes, tax breakdown, traces)
// are deleted with the same options (transaction) as the invoice; storage is the caller's job,
// after its commit.
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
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
  const handlerMeta = {
    repositoryOptions: { transaction: tx, auditing: { marker: 'AUD' } },
  } as never;
  const descriptor = { supplierDocumentId: documentId, file: { filename: 'a.pdf' } };

  let calls: string[];
  const repository = { findById: vi.fn(), deleteById: vi.fn() };
  const positionRepository = { get: vi.fn(), delete: vi.fn() };
  const positionTaxRepository = { delete: vi.fn() };
  const taxBreakdownRepository = { delete: vi.fn() };
  const traceRepository = { delete: vi.fn() };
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
    positionRepository.get.mockResolvedValue([{ id: 'pos-1' }, { id: 'pos-2' }]);
    positionRepository.delete.mockImplementation(async () => {
      calls.push('positions');
    });
    positionTaxRepository.delete.mockImplementation(async () => {
      calls.push('positionTaxes');
    });
    taxBreakdownRepository.delete.mockImplementation(async () => {
      calls.push('taxBreakdowns');
    });
    traceRepository.delete.mockImplementation(async () => {
      calls.push('traces');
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
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
          useValue: positionRepository,
        },
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
          useValue: positionTaxRepository,
        },
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
          useValue: taxBreakdownRepository,
        },
        {
          provide: BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository,
          useValue: traceRepository,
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
    expect(calls).toEqual([
      'document',
      'positionTaxes',
      'positions',
      'taxBreakdowns',
      'traces',
      'invoice',
    ]);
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

  it('deletes the lines, the taxes of those lines, the tax breakdown and the traces of THIS invoice, in the caller transaction', async () => {
    await service.main(invoiceId, undefined, handlerMeta);

    const byInvoice = { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } };
    const expectedOptions = {
      deleteOptions: (handlerMeta as any).repositoryOptions,
      handlerMeta,
    };

    expect(positionRepository.get).toHaveBeenCalledWith({ queryStatement: byInvoice, handlerMeta });
    expect(positionTaxRepository.delete).toHaveBeenCalledWith({
      queryStatement: { where: { purchaseInvoicePositionId: { in: ['pos-1', 'pos-2'] } } },
      ...expectedOptions,
    });
    expect(positionRepository.delete).toHaveBeenCalledWith({
      queryStatement: byInvoice,
      ...expectedOptions,
    });
    expect(taxBreakdownRepository.delete).toHaveBeenCalledWith({
      queryStatement: byInvoice,
      ...expectedOptions,
    });
    // The trace aggregate has no auditing (hasAuditing: false): its delete keeps the transaction
    // but must not carry the caller's auditing, and must not mutate the shared options.
    expect(traceRepository.delete).toHaveBeenCalledWith({
      queryStatement: byInvoice,
      deleteOptions: { transaction: tx },
      handlerMeta,
    });
    expect((handlerMeta as any).repositoryOptions.auditing).toEqual({ marker: 'AUD' });
  });

  it('skips the line-tax delete when the invoice has no lines', async () => {
    positionRepository.get.mockResolvedValue([]);

    await service.main(invoiceId, undefined, handlerMeta);

    expect(positionTaxRepository.delete).not.toHaveBeenCalled();
    expect(repository.deleteById).toHaveBeenCalledTimes(1);
  });

  it('propagates a failing dependent delete without deleting the invoice', async () => {
    traceRepository.delete.mockRejectedValue(new Error('trace refused'));

    await expect(service.main(invoiceId, undefined, handlerMeta)).rejects.toThrow('trace refused');
    expect(repository.deleteById).not.toHaveBeenCalled();
  });
});
