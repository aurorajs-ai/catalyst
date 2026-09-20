// TDD — RED phase for BusinessPartnerPortalRecoverSupplierDocumentHandler.
//
// BR-BPP-SUPPLIER-DOCUMENT-002: a supplier-document can only recover from
// REJECTED to UPLOADED. The transition is atomic: the SAME update call sets
// `status = UPLOADED` and clears `rejectionNotes` to null. Any other origin
// status throws BadRequestException without persisting. The target status is
// decided server-side — the client payload only carries `id`.
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalFindSupplierDocumentByIdService,
  BusinessPartnerPortalUpdateSupplierDocumentByIdService,
} from '@app/business-partner-portal/supplier-document/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalRecoverSupplierDocumentHandler } from './business-partner-portal-recover-supplier-document.handler.js';

const DOCUMENT_ID = 'doc-uuid-3333';

const buildDocument = (
  status: BusinessPartnerPortalSupplierDocumentStatusEnum,
  rejectionNotes: string | null = null,
) => ({
  id: DOCUMENT_ID,
  status,
  rejectionNotes,
});

describe('BusinessPartnerPortalRecoverSupplierDocumentHandler', () => {
  let handler: BusinessPartnerPortalRecoverSupplierDocumentHandler;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalRecoverSupplierDocumentHandler,
        { provide: BusinessPartnerPortalFindSupplierDocumentByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
          useValue: updateByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalRecoverSupplierDocumentHandler);
  });

  it('transitions REJECTED -> UPLOADED clearing rejectionNotes atomically and returns true', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED, 'motivo X'),
    );

    const result = await handler.main({ id: DOCUMENT_ID }, undefined, undefined);

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(updateByIdService.main).toHaveBeenCalledWith(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        rejectionNotes: null,
      },
      undefined,
      undefined,
    );
    expect(result).toBe(true);
  });

  it('recovers a REJECTED document that already has rejectionNotes = null', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED, null),
    );

    await handler.main({ id: DOCUMENT_ID }, undefined, undefined);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        rejectionNotes: null,
      },
      undefined,
      undefined,
    );
  });

  it.each([
    BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.SENT_FOR_PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD,
  ])('rejects the transition from %s with BadRequestException and does not persist', async (status) => {
    findByIdService.main.mockResolvedValue(buildDocument(status));

    await expect(handler.main({ id: DOCUMENT_ID }, undefined, undefined)).rejects.toThrow(
      BadRequestException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the document does not exist (e.g. soft-deleted) and does not persist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: 'missing' }, undefined, undefined)).rejects.toThrow(
      NotFoundException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('ignores a client-supplied status and always decides UPLOADED server-side', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED, 'motivo X'),
    );

    await handler.main(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
        businessPartnerId: 'attacker-supplied',
      },
      undefined,
      undefined,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        rejectionNotes: null,
      },
      undefined,
      undefined,
    );
    expect(updateByIdService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ businessPartnerId: expect.anything() }),
      undefined,
      undefined,
    );
  });
});
