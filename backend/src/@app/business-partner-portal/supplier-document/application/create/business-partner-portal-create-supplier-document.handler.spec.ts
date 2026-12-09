// Raw received document: tenantId/businessPartnerId are unknown until identification for
// the EMAIL/MANUAL channels, so the standard create endpoint must accept a payload with
// both explicitly null. receptionChannel has no default (every writer states it
// explicitly) and is rejected when explicitly null.
import { BusinessPartnerPortalSupplierDocumentReceptionChannelEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import {
  BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
  BusinessPartnerPortalSupplierDocumentReceptionService,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalCreateSupplierDocumentHandler } from './business-partner-portal-create-supplier-document.handler.js';

describe('BusinessPartnerPortalCreateSupplierDocumentHandler — raw received document', () => {
  let handler: BusinessPartnerPortalCreateSupplierDocumentHandler;

  const receptionService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const purchaseInvoiceLinkService = { assertPurchaseInvoiceHeaderNotAlreadyLinked: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreateSupplierDocumentHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalSupplierDocumentReceptionService,
          useValue: receptionService,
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

    handler = moduleRef.get(BusinessPartnerPortalCreateSupplierDocumentHandler);
  });

  it('accepts a payload with explicit null tenantId/businessPartnerId when the channel is EMAIL', async () => {
    const payload = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      legalEntityId: 'f47ac10b-58cc-4372-a567-0e02b2c3d480',
      tenantId: null,
      businessPartnerId: null,
      receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.EMAIL,
      status: 'UPLOADED',
      retryCount: 0,
      isArchived: false,
    };
    findByIdService.main.mockResolvedValue(payload);

    const result = await handler.main(payload as any, handlerMeta as any);

    expect(receptionService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(result).toEqual(payload);
  });

  it('rejects a payload with receptionChannel explicitly null (no default, no omission)', async () => {
    const payload = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d481',
      receptionChannel: null,
      status: 'UPLOADED',
      retryCount: 0,
      isArchived: false,
    };

    await expect(handler.main(payload as any, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  // BR-BPP-SUPPLIER-DOCUMENT-040: ocrData is read-only on the API; the field schema (real, not
  // mocked) rejects the key, so dropping `readOnly` from the YAML makes this case fail.
  it('rejects a payload carrying ocrData with 400 — reception service NOT called', async () => {
    const payload = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d482',
      receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.EMAIL,
      status: 'UPLOADED',
      retryCount: 0,
      isArchived: false,
      ocrData: { invoiceNumber: 'INV-1' },
    };

    await expect(handler.main(payload as any, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(receptionService.main).not.toHaveBeenCalled();
  });
});
