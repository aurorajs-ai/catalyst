// BR-BPP-SUPPLIER-DOCUMENT-017: a LINKED document belongs to the purchase invoice; deleting it
// from supplier-document is rejected (BadRequestException, delete service never called). Any
// other status is deleted as usual.
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalDeleteSupplierDocumentByIdHandler } from './business-partner-portal-delete-supplier-document-by-id.handler.js';

describe('BusinessPartnerPortalDeleteSupplierDocumentByIdHandler', () => {
  let handler: BusinessPartnerPortalDeleteSupplierDocumentByIdHandler;

  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalDeleteSupplierDocumentByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
          useValue: deleteByIdService,
        },
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalDeleteSupplierDocumentByIdHandler);
  });

  it('rejects deleting a LINKED document — delete service NOT called', async () => {
    findByIdService.main.mockResolvedValue({
      id,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
    });

    await expect(handler.main(id, undefined, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    await expect(handler.main(id, undefined, handlerMeta as any)).rejects.toThrow(
      'cannot be deleted from status: LINKED',
    );
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it.each([
    BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.DISCARDED,
  ])('deletes a %s document', async (status) => {
    findByIdService.main.mockResolvedValue({ id, status });

    await handler.main(id, undefined, handlerMeta as any);

    expect(deleteByIdService.main).toHaveBeenCalledWith(id, undefined, handlerMeta);
  });
});
