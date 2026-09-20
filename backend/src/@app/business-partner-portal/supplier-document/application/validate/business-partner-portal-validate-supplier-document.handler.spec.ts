// TDD — RED phase for BusinessPartnerPortalValidateSupplierDocumentHandler.
//
// BR-BPP-SUPPLIER-DOCUMENT-001: a supplier-document can only transition manually
// to VALIDATED when its current status is UPLOADED. Any other origin status
// throws BadRequestException and leaves the document unmodified. The target
// status is decided server-side — the client payload only carries `id`.
//
// Mocks BusinessPartnerPortalFindSupplierDocumentByIdService (read-before-write)
// and BusinessPartnerPortalUpdateSupplierDocumentByIdService (persistence) —
// both injected via the module's OWN barrel (`@app/business-partner-portal/
// supplier-document`), mirroring the sibling
// BusinessPartnerPortalUpdateSupplierDocumentByIdHandler in this same module
// (find-by-id.handler.ts / update-by-id.handler.ts already do this without any
// cycle: the barrel self-import risk documented on
// BusinessPartnerPortalIamProvisioningService is a CROSS-module A->B->A cycle
// (shared/ <-> business-partner/), not this same-module case).
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalFindSupplierDocumentByIdService,
  BusinessPartnerPortalUpdateSupplierDocumentByIdService,
} from '@app/business-partner-portal/supplier-document/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalValidateSupplierDocumentHandler } from './business-partner-portal-validate-supplier-document.handler.js';

const DOCUMENT_ID = 'doc-uuid-1111';

const buildDocument = (status: BusinessPartnerPortalSupplierDocumentStatusEnum) => ({
  id: DOCUMENT_ID,
  status,
});

describe('BusinessPartnerPortalValidateSupplierDocumentHandler', () => {
  let handler: BusinessPartnerPortalValidateSupplierDocumentHandler;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalValidateSupplierDocumentHandler,
        { provide: BusinessPartnerPortalFindSupplierDocumentByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
          useValue: updateByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalValidateSupplierDocumentHandler);
  });

  it('transitions UPLOADED -> VALIDATED and returns true', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED),
    );

    const result = await handler.main({ id: DOCUMENT_ID }, undefined, undefined);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: DOCUMENT_ID, status: BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED },
      undefined,
      undefined,
    );
    expect(result).toBe(true);
  });

  it.each([
    BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD,
    BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.SENT_FOR_PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
    BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
  ])('rejects the transition from %s with BadRequestException and does not persist', async (status) => {
    findByIdService.main.mockResolvedValue(buildDocument(status));

    await expect(handler.main({ id: DOCUMENT_ID }, undefined, undefined)).rejects.toThrow(
      BadRequestException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the document does not exist and does not persist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: 'missing' }, undefined, undefined)).rejects.toThrow(
      NotFoundException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('ignores a client-supplied status and always decides VALIDATED server-side', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED),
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
      { id: DOCUMENT_ID, status: BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED },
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
