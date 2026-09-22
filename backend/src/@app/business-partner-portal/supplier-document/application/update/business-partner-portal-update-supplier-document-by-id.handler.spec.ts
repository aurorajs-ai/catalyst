// BR-BPP-SUPPLIER-DOCUMENT-005: ocrData is the original OCR extraction and is write-once.
// A second write that DIFFERS from the persisted value is rejected (ConflictException,
// update service never called); an identical echo (the admin form resends the whole
// record) and the first write (persisted null) are both accepted.
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService } from '@app/business-partner-portal/supplier-document/shared/index.js';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalUpdateSupplierDocumentByIdHandler } from './business-partner-portal-update-supplier-document-by-id.handler.js';

describe('BusinessPartnerPortalUpdateSupplierDocumentByIdHandler — ocrData write-once', () => {
  let handler: BusinessPartnerPortalUpdateSupplierDocumentByIdHandler;

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const purchaseInvoiceLinkService = { assertPurchaseInvoiceHeaderNotAlreadyLinked: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const firstOcrData = { invoiceNumber: 'INV-1', amount: 100 };
  const differentOcrData = { invoiceNumber: 'INV-2', amount: 200 };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdateSupplierDocumentByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
          useValue: purchaseInvoiceLinkService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdateSupplierDocumentByIdHandler);
  });

  it('accepts the first write when the persisted ocrData is null', async () => {
    const persisted = { id, ocrData: null, purchaseInvoiceHeaderId: null };
    findByIdService.main.mockResolvedValue(persisted);

    const payload = { id, ocrData: firstOcrData };
    await handler.main(payload as any, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id, ocrData: firstOcrData }),
      undefined,
      handlerMeta,
    );
  });

  it('rejects a second write that DIFFERS from the persisted ocrData — update service NOT called', async () => {
    const persisted = { id, ocrData: firstOcrData, purchaseInvoiceHeaderId: null };
    findByIdService.main.mockResolvedValue(persisted);

    const payload = { id, ocrData: differentOcrData };

    await expect(handler.main(payload as any, undefined, handlerMeta as any)).rejects.toThrow(
      ConflictException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts an identical echo of the already-persisted ocrData', async () => {
    const persisted = { id, ocrData: firstOcrData, purchaseInvoiceHeaderId: null };
    findByIdService.main.mockResolvedValue(persisted);

    // The admin form resends the whole record, including the field it never changed.
    const payload = { id, ocrData: { ...firstOcrData } };
    await handler.main(payload as any, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalled();
  });
});
