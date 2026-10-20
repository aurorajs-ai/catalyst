// TDD — RED phase for BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler.
//
// Tenant variant of the upload-files flow: the supplier uploads THEIR OWN
// document from the portal. Owner scoping is the whole point of this test
// file — `businessPartnerId`/`tenantId` are NEVER read from client input (the
// tenant payload type has no such fields at all); they are ALWAYS derived
// server-side from the authenticated account's linked
// BusinessPartnerPortalPartnerContact (accountId -> businessPartnerId/tenantId).
// An authenticated account with no linked partner-contact cannot upload, and
// an account linked to MORE THAN ONE partner-contact is an explicit ambiguous
// owner error rather than a silent "first match wins" pick.
import {
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/index.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/index.js';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Readable } from 'node:stream';

import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler } from './business-partner-portal-upload-files-supplier-document-tenant.handler.js';

// @ApplySchema's IdTypeHandler requires RFC 4122 shape — real UUIDs, not readable stubs.
const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d482';
const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d483';
const TENANT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d484';
const BUSINESS_PARTNER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d485';
const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d486';
const OTHER_LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d487';
const NOT_ASSIGNED_LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d488';

const assignment = (legalEntityId: string) => ({
  id: `assignment-${legalEntityId}`,
  businessPartnerId: BUSINESS_PARTNER_ID,
  legalEntityId,
});

const uploadedFile: StorageAccountFileManagerFile = {
  id: 'file-uuid-2222',
  originFilename: 'invoice.pdf',
  filename: 'invoice.pdf',
  mimetype: 'application/pdf',
  extension: '.pdf',
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
  isUploaded: true,
  // What a private upload returns: the cleanup must pass it back to deleteFile.
  visibility: 'private',
};

const currentAccount = { id: ACCOUNT_ID } as IamAccount;

const singleLinkedPartnerContact = {
  id: 'contact-uuid-2222',
  accountId: ACCOUNT_ID,
  businessPartnerId: BUSINESS_PARTNER_ID,
  tenantId: TENANT_ID,
};

const buildResolvedFilePayload = () => ({
  id: 'upload-uuid-2222',
  file: {
    stream: Readable.from(['pdf-bytes']),
    filename: 'invoice.pdf',
    mimetype: 'application/pdf',
  },
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
});

describe('BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler', () => {
  let handler: BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler;
  const fileManager = { uploadFiles: vi.fn(), deleteFile: vi.fn() };
  const getPartnerContactsService = { main: vi.fn() };
  const receptionService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const getBusinessPartnersLegalEntitiesService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    // Default: the supplier is assigned to exactly one legal entity.
    getBusinessPartnersLegalEntitiesService.main.mockResolvedValue([assignment(LEGAL_ENTITY_ID)]);
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler,
        { provide: STORAGE_ACCOUNT_FILE_MANAGER, useValue: fileManager },
        {
          provide: BusinessPartnerPortalGetPartnerContactsService,
          useValue: getPartnerContactsService,
        },
        {
          provide: BusinessPartnerPortalSupplierDocumentReceptionService,
          useValue: receptionService,
        },
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
          useValue: getBusinessPartnersLegalEntitiesService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler);
  });

  it("derives businessPartnerId/tenantId from the caller's linked partner-contact, uploads, and creates the document as UPLOADED", async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    const hydrated = {
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      file: uploadedFile,
    };
    findByIdService.main.mockResolvedValue(hydrated);

    const result = await handler.main(
      { id: DOCUMENT_ID, documentNumber: 'DOC-002', files: [buildResolvedFilePayload()] },
      { timezone: 'UTC', currentAccount },
    );

    expect(getPartnerContactsService.main).toHaveBeenCalledWith(
      { where: { accountId: { eq: ACCOUNT_ID } } },
      undefined,
      expect.anything(),
    );
    // BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS
    // private — FIXED policy, no per-file toggle.
    expect(fileManager.uploadFiles).toHaveBeenCalledWith(expect.anything(), {
      visibility: 'private',
    });
    expect(receptionService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.PORTAL,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        file: uploadedFile,
      }),
      expect.anything(),
    );
    expect(result).toEqual(hydrated);
  });

  it('NEVER trusts a client-supplied businessPartnerId/tenantId — only the resolved partner-contact ids reach the create service', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });

    await handler.main(
      {
        id: DOCUMENT_ID,
        files: [buildResolvedFilePayload()],
        // A malicious client cannot even pass these — the tenant payload type
        // has no businessPartnerId/tenantId slot — but assert defensively that
        // whatever is persisted matches the SERVER-derived ids, not attacker
        // data smuggled through an untyped call site. Well-formed UUIDs (not
        // the real owner's) so the smuggled value clears @ApplySchema's format
        // check and the assertion below proves the SERVER-derived ids win.
        ...({
          businessPartnerId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4aa',
          tenantId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4bb',
        } as object),
      },
      { currentAccount },
    );

    expect(receptionService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        businessPartnerId: BUSINESS_PARTNER_ID,
        tenantId: TENANT_ID,
        receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.PORTAL,
      }),
      expect.anything(),
    );
  });

  it('throws ForbiddenException and never uploads when the authenticated account has no linked partner-contact', async () => {
    getPartnerContactsService.main.mockResolvedValue([]);

    await expect(
      handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
    ).rejects.toThrow(ForbiddenException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('throws ConflictException and never uploads when the authenticated account has MORE THAN ONE linked partner-contact (ambiguous owner)', async () => {
    getPartnerContactsService.main.mockResolvedValue([
      singleLinkedPartnerContact,
      {
        id: 'contact-uuid-2222-b',
        accountId: ACCOUNT_ID,
        businessPartnerId: 'bp-uuid-other',
        tenantId: 'tenant-uuid-other',
      },
    ]);

    await expect(
      handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
    ).rejects.toThrow(ConflictException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException and never looks up a partner-contact when no authenticated account is present', async () => {
    await expect(
      handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, {}),
    ).rejects.toThrow(UnauthorizedException);

    expect(getPartnerContactsService.main).not.toHaveBeenCalled();
    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
  });

  it('throws BadRequestException and never persists when the file count is not exactly one', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);

    await expect(handler.main({ id: DOCUMENT_ID, files: [] }, { currentAccount })).rejects.toThrow(
      BadRequestException,
    );

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('NEVER trusts a client-smuggled id/relativePathSegments/containerName — pins them server-side from the resolved owner', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });

    const smuggledFilePayload = {
      ...buildResolvedFilePayload(),
      id: 'attacker-chosen-id',
      relativePathSegments: ['..', '..', 'etc'],
      containerName: 'attacker-chosen-container',
    };

    await handler.main({ id: DOCUMENT_ID, files: [smuggledFilePayload] }, { currentAccount });

    const [[uploadedPayloads]] = fileManager.uploadFiles.mock.calls;
    const [pinnedFile] = uploadedPayloads;
    expect(pinnedFile.id).not.toBe('attacker-chosen-id');
    expect(pinnedFile.relativePathSegments).toEqual([
      'business-partner-portal',
      'supplier-document',
      TENANT_ID,
      BUSINESS_PARTNER_ID,
    ]);
    expect(pinnedFile.containerName).toBeUndefined();
  });

  it('throws BadRequestException for a disallowed mimetype and never calls the port or persists', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);

    await expect(
      handler.main(
        {
          id: DOCUMENT_ID,
          files: [
            {
              ...buildResolvedFilePayload(),
              file: { ...buildResolvedFilePayload().file, mimetype: 'text/html' },
            },
          ],
        },
        { currentAccount },
      ),
    ).rejects.toThrow(BadRequestException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('pins the stored extension from the VALIDATED mimetype, never the client-chosen filename extension (stored-XSS guard)', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });

    const dangerousFilePayload = {
      id: 'upload-uuid-2222',
      file: {
        stream: Readable.from(['png-bytes']),
        filename: 'evil.svg',
        mimetype: 'image/png',
      },
      relativePathSegments: ['business-partner-portal', 'supplier-document'],
    };

    await handler.main({ id: DOCUMENT_ID, files: [dangerousFilePayload] }, { currentAccount });

    const [[uploadedPayloads]] = fileManager.uploadFiles.mock.calls;
    const [pinnedFile] = uploadedPayloads;
    expect(pinnedFile.file.filename.endsWith('.png')).toBe(true);
    expect(pinnedFile.file.filename.endsWith('.svg')).toBe(false);
  });

  it('rejects an invalid documentType via @ApplySchema before it reaches the create service', async () => {
    // @ApplySchema validates the aggregate-shaped fields on this externally-reachable
    // endpoint, same as the admin handler.
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);

    // @Sanitize's wrapper is a plain (non-async) function: sanitizeRecord throws
    // SYNCHRONOUSLY, before the async main() body ever runs.
    expect(() =>
      handler.main(
        {
          id: DOCUMENT_ID,
          documentType: 'NOT_A_REAL_TYPE' as any,
          files: [buildResolvedFilePayload()],
        },
        { currentAccount },
      ),
    ).toThrow(BadRequestException);

    expect(getPartnerContactsService.main).not.toHaveBeenCalled();
    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('deletes the just-uploaded blob when receptionService.main throws after a successful upload', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    fileManager.deleteFile.mockResolvedValue(undefined);
    const createError = new Error('persistence failed');
    receptionService.main.mockRejectedValue(createError);

    await expect(
      handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
    ).rejects.toThrow(createError);

    expect(fileManager.deleteFile).toHaveBeenCalledWith({
      filename: uploadedFile.filename,
      relativePathSegments: uploadedFile.relativePathSegments,
      containerName: uploadedFile.containerName,
      visibility: 'private',
    });
    expect(findByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes the blob and rethrows the original error when the reception fails on the extraction enqueue', async () => {
    getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    const enqueueError = new Error('redis went away');
    fileManager.deleteFile.mockResolvedValue(undefined);
    receptionService.main.mockRejectedValue(enqueueError);

    await expect(
      handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
    ).rejects.toBe(enqueueError);

    expect(fileManager.deleteFile).toHaveBeenCalledWith(
      expect.objectContaining({ filename: uploadedFile.filename, visibility: 'private' }),
    );
  });

  describe('legal entity of the upload', () => {
    const arrange = () => {
      getPartnerContactsService.main.mockResolvedValue([singleLinkedPartnerContact]);
      fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
      receptionService.main.mockResolvedValue(undefined);
      findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });
    };

    const expectNothingStored = () => {
      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(receptionService.main).not.toHaveBeenCalled();
    };

    it('stores the only legal entity of the supplier when none is indicated', async () => {
      arrange();

      await handler.main(
        { id: DOCUMENT_ID, files: [buildResolvedFilePayload()] },
        { currentAccount },
      );

      expect(getBusinessPartnersLegalEntitiesService.main).toHaveBeenCalledWith(
        { where: { businessPartnerId: { eq: BUSINESS_PARTNER_ID } } },
        undefined,
        expect.anything(),
      );
      expect(receptionService.main).toHaveBeenCalledWith(
        expect.objectContaining({ legalEntityId: LEGAL_ENTITY_ID }),
        expect.anything(),
      );
    });

    it('rejects and stores nothing when the supplier has several legal entities and none is indicated', async () => {
      arrange();
      getBusinessPartnersLegalEntitiesService.main.mockResolvedValue([
        assignment(LEGAL_ENTITY_ID),
        assignment(OTHER_LEGAL_ENTITY_ID),
      ]);

      await expect(
        handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
      ).rejects.toThrow(BadRequestException);

      expectNothingStored();
    });

    it('stores the indicated legal entity when the supplier has several and it is one of them', async () => {
      arrange();
      getBusinessPartnersLegalEntitiesService.main.mockResolvedValue([
        assignment(LEGAL_ENTITY_ID),
        assignment(OTHER_LEGAL_ENTITY_ID),
      ]);

      await handler.main(
        {
          id: DOCUMENT_ID,
          legalEntityId: OTHER_LEGAL_ENTITY_ID,
          files: [buildResolvedFilePayload()],
        },
        { currentAccount },
      );

      expect(receptionService.main).toHaveBeenCalledWith(
        expect.objectContaining({ legalEntityId: OTHER_LEGAL_ENTITY_ID }),
        expect.anything(),
      );
    });

    it('rejects and stores nothing when the indicated legal entity is not assigned to the supplier', async () => {
      arrange();

      await expect(
        handler.main(
          {
            id: DOCUMENT_ID,
            legalEntityId: NOT_ASSIGNED_LEGAL_ENTITY_ID,
            files: [buildResolvedFilePayload()],
          },
          { currentAccount },
        ),
      ).rejects.toThrow(BadRequestException);

      expectNothingStored();
    });

    it('rejects and stores nothing when the supplier has no legal entity assigned', async () => {
      arrange();
      getBusinessPartnersLegalEntitiesService.main.mockResolvedValue([]);

      await expect(
        handler.main({ id: DOCUMENT_ID, files: [buildResolvedFilePayload()] }, { currentAccount }),
      ).rejects.toThrow(ForbiddenException);

      expectNothingStored();
    });
  });
});
