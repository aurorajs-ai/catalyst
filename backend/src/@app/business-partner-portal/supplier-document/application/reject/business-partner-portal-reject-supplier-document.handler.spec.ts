// TDD — RED phase for BusinessPartnerPortalRejectSupplierDocumentHandler.
//
// A supplier-document can transition to
// REJECTED from UPLOADED, VALIDATED, SENT_FOR_PROCESSING, PROCESSING, PROCESSED
// or ERROR, setting `rejectionNotes` from the payload. LINKED and PENDING_UPLOAD
// (and an already-REJECTED document) are NOT rejectable and throw
// BadRequestException without persisting. The target status is decided
// server-side — only `rejectionNotes` comes from the client.
//
// Same DI shape as the validate handler: find-by-id + update-by-id services
// injected via the module's own barrel (established sibling pattern in this
// module, see business-partner-portal-update-supplier-document-by-id.handler.ts).
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalFindSupplierDocumentByIdService,
  BusinessPartnerPortalUpdateSupplierDocumentByIdService,
} from '@app/business-partner-portal/supplier-document/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalRejectSupplierDocumentHandler } from './business-partner-portal-reject-supplier-document.handler.js';

const DOCUMENT_ID = 'doc-uuid-2222';

const buildDocument = (status: BusinessPartnerPortalSupplierDocumentStatusEnum) => ({
  id: DOCUMENT_ID,
  status,
});

describe('BusinessPartnerPortalRejectSupplierDocumentHandler', () => {
  let handler: BusinessPartnerPortalRejectSupplierDocumentHandler;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalRejectSupplierDocumentHandler,
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
          useValue: updateByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalRejectSupplierDocumentHandler);
  });

  it.each([
    BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.SENT_FOR_PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
  ])('transitions %s -> REJECTED persisting rejectionNotes and returns true', async (status) => {
    findByIdService.main.mockResolvedValue(buildDocument(status));

    const result = await handler.main(
      { id: DOCUMENT_ID, rejectionNotes: 'missing tax id' },
      undefined,
      undefined,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
        rejectionNotes: 'missing tax id',
      },
      undefined,
      undefined,
    );
    expect(result).toBe(true);
  });

  it.each([
    BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
    BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD,
    BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
  ])(
    'rejects the transition from %s with BadRequestException and does not persist',
    async (status) => {
      findByIdService.main.mockResolvedValue(buildDocument(status));

      await expect(
        handler.main({ id: DOCUMENT_ID, rejectionNotes: 'x' }, undefined, undefined),
      ).rejects.toThrow(BadRequestException);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    },
  );

  it('throws NotFoundException when the document does not exist and does not persist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: 'missing', rejectionNotes: 'x' }, undefined, undefined),
    ).rejects.toThrow(NotFoundException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty string', ''],
    ['a whitespace-only string', '   '],
  ])(
    'throws BadRequestException when rejectionNotes is %s and does not persist',
    async (_label, rejectionNotes) => {
      findByIdService.main.mockResolvedValue(
        buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED),
      );

      await expect(
        handler.main({ id: DOCUMENT_ID, rejectionNotes }, undefined, undefined),
      ).rejects.toThrow(BadRequestException);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    },
  );

  it('ignores a client-supplied status and always decides REJECTED server-side', async () => {
    findByIdService.main.mockResolvedValue(
      buildDocument(BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED),
    );

    await handler.main(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
        businessPartnerId: 'attacker-supplied',
        rejectionNotes: 'note',
      },
      undefined,
      undefined,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      {
        id: DOCUMENT_ID,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
        rejectionNotes: 'note',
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
