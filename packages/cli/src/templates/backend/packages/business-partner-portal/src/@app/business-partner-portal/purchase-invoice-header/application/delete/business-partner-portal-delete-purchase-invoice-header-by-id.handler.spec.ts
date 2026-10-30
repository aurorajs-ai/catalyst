// The invoice and its linked document row go in ONE transaction; the stored file goes only after
// the commit.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler } from './business-partner-portal-delete-purchase-invoice-header-by-id.handler.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from './business-partner-portal-delete-purchase-invoice-header-by-id.service.js';

describe('BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler', () => {
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const tx = { marker: 'DELETE_TX' };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const descriptor = { supplierDocumentId: 'doc-1', file: { filename: 'a.pdf' } };

  let sequence: string[];
  const db = { transaction: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const deleteByIdService = { main: vi.fn() };
  const documentDeleteService = { deleteStoredFile: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  let handler: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    findByIdService.main.mockResolvedValue({ id });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      sequence.push('begin');
      const result = await callback(tx);
      sequence.push('commit');
      return result;
    });
    deleteByIdService.main.mockImplementation(async () => {
      sequence.push('rows');
      return descriptor;
    });
    documentDeleteService.deleteStoredFile.mockImplementation(async () => {
      sequence.push('file');
    });
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
          useValue: deleteByIdService,
        },
        {
          provide: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
          useValue: documentDeleteService,
        },
      ],
    }).compile();
    handler = moduleRef.get(BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler);
  });

  it('deletes the rows inside one transaction and the file only after the commit', async () => {
    await handler.main(id, undefined, handlerMeta as any);

    expect(sequence).toEqual(['begin', 'rows', 'commit', 'file']);
    const meta = deleteByIdService.main.mock.calls[0][2];
    expect(meta.repositoryOptions).toEqual({ auditing: null, transaction: tx });
    expect(documentDeleteService.deleteStoredFile).toHaveBeenCalledWith(descriptor);
  });

  it('never deletes the file when the transaction rolls back', async () => {
    // The rows are deleted inside the callback (the service returns a descriptor) and the
    // transaction then fails on commit.
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      await callback(tx);
      throw new Error('commit failed');
    });

    await expect(handler.main(id, undefined, handlerMeta as any)).rejects.toThrow('commit failed');
    expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    expect(documentDeleteService.deleteStoredFile).not.toHaveBeenCalled();
  });

  it('touches no storage for an invoice without a linked file', async () => {
    deleteByIdService.main.mockResolvedValue(undefined);

    await handler.main(id, undefined, handlerMeta as any);

    expect(documentDeleteService.deleteStoredFile).not.toHaveBeenCalled();
  });

  it('throws NotFound and opens no transaction for an unknown invoice', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(id, undefined, handlerMeta as any)).rejects.toThrow(
      NotFoundException,
    );
    expect(db.transaction).not.toHaveBeenCalled();
  });
});
