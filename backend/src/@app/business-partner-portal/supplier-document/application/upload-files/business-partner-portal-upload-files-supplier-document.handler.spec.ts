// TDD — RED phase for BusinessPartnerPortalUploadFilesSupplierDocumentHandler.
//
// Consumes the cross-BC storage-account port (STORAGE_ACCOUNT_FILE_MANAGER,
// D9 zero-leak variant): the handler resolves the already-stream-mapped file
// payload through the port, then creates a BRAND NEW supplier-document with
// status UPLOADED and `file` set to the port's result. The resolver upstream
// is responsible for turning the GraphQL `Upload` scalar into a stream
// (mirrors storageAccountMapResolverFilesWithStream) — the handler never
// touches the raw Upload promise.
//
// `file` is a single jsonb column on the aggregate (one physical file per
// document), while the storage port's `uploadFiles` is plural — `files`
// therefore accepts an array to match the port's contract, but exactly one
// entry is expected per call (documented in the handler).
import {
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/index.js';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Readable } from 'node:stream';

import { BusinessPartnerPortalUploadFilesSupplierDocumentHandler } from './business-partner-portal-upload-files-supplier-document.handler.js';

// @ApplySchema's IdTypeHandler requires RFC 4122 shape — real UUIDs, not readable stubs.
const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TENANT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';
const BUSINESS_PARTNER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d481';

const uploadedFile: StorageAccountFileManagerFile = {
  id: 'file-uuid-1111',
  originFilename: 'invoice.pdf',
  filename: 'invoice.pdf',
  mimetype: 'application/pdf',
  extension: '.pdf',
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
  isUploaded: true,
  // What a private upload returns: the cleanup must pass it back to deleteFile.
  visibility: 'private',
};

const buildResolvedFilePayload = () => ({
  id: 'upload-uuid-1111',
  file: {
    stream: Readable.from(['pdf-bytes']),
    filename: 'invoice.pdf',
    mimetype: 'application/pdf',
  },
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
});

describe('BusinessPartnerPortalUploadFilesSupplierDocumentHandler', () => {
  let handler: BusinessPartnerPortalUploadFilesSupplierDocumentHandler;
  const fileManager = { uploadFiles: vi.fn(), deleteFile: vi.fn() };
  const receptionService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUploadFilesSupplierDocumentHandler,
        { provide: STORAGE_ACCOUNT_FILE_MANAGER, useValue: fileManager },
        {
          provide: BusinessPartnerPortalSupplierDocumentReceptionService,
          useValue: receptionService,
        },
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUploadFilesSupplierDocumentHandler);
  });

  it('uploads the file via the storage port, creates the document as UPLOADED, and returns it', async () => {
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    const hydrated = {
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      file: uploadedFile,
    };
    findByIdService.main.mockResolvedValue(hydrated);

    const filePayload = buildResolvedFilePayload();
    const result = await handler.main(
      {
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        documentNumber: 'DOC-001',
        files: [filePayload],
      },
      { timezone: 'UTC' },
    );

    expect(fileManager.uploadFiles).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          file: filePayload.file,
          relativePathSegments: [
            'business-partner-portal',
            'supplier-document',
            TENANT_ID,
            BUSINESS_PARTNER_ID,
          ],
        }),
      ],
      { visibility: 'private' },
    );
    expect(receptionService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        documentNumber: 'DOC-001',
        receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.MANUAL,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        file: uploadedFile,
        retryCount: 0,
        isArchived: false,
      }),
      expect.anything(),
    );
    expect(findByIdService.main).toHaveBeenCalledWith(DOCUMENT_ID, {}, expect.anything());
    expect(result).toEqual(hydrated);
  });

  it('throws BadRequestException and never calls the port or persists when no file is provided', async () => {
    await expect(
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        files: [],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('throws BadRequestException and never persists when more than one file is provided', async () => {
    await expect(
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        files: [buildResolvedFilePayload(), buildResolvedFilePayload()],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('NEVER trusts a client-smuggled id/relativePathSegments/containerName — pins them server-side before calling the storage port', async () => {
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });

    const smuggledFilePayload = {
      ...buildResolvedFilePayload(),
      id: 'attacker-chosen-id',
      relativePathSegments: ['..', '..', 'etc'],
      containerName: 'attacker-chosen-container',
    };

    await handler.main({
      id: DOCUMENT_ID,
      tenantId: TENANT_ID,
      businessPartnerId: BUSINESS_PARTNER_ID,
      files: [smuggledFilePayload],
    });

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
    await expect(
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        files: [
          {
            ...buildResolvedFilePayload(),
            file: { ...buildResolvedFilePayload().file, mimetype: 'text/html' },
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('pins the stored extension from the VALIDATED mimetype, never the client-chosen filename extension (stored-XSS guard)', async () => {
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    findByIdService.main.mockResolvedValue({ id: DOCUMENT_ID });

    // Allowed mimetype (image/png) but a dangerous client-chosen filename
    // (`evil.svg`). serve-static resolves content-type from the STORED
    // filename's extension, so if the client extension survives, an attacker
    // uploads an `image/png`-declared payload with attacker-controlled bytes
    // and gets it served back as `image/svg+xml` — stored XSS.
    const dangerousFilePayload = {
      id: 'upload-uuid-1111',
      file: {
        stream: Readable.from(['png-bytes']),
        filename: 'evil.svg',
        mimetype: 'image/png',
      },
      relativePathSegments: ['business-partner-portal', 'supplier-document'],
    };

    await handler.main({
      id: DOCUMENT_ID,
      tenantId: TENANT_ID,
      businessPartnerId: BUSINESS_PARTNER_ID,
      files: [dangerousFilePayload],
    });

    const [[uploadedPayloads]] = fileManager.uploadFiles.mock.calls;
    const [pinnedFile] = uploadedPayloads;
    expect(pinnedFile.file.filename.endsWith('.png')).toBe(true);
    expect(pinnedFile.file.filename.endsWith('.svg')).toBe(false);
  });

  it('rejects an invalid currencyCode via @ApplySchema before it reaches the create service', async () => {
    // @ApplySchema is what validates documentType, supplierInvoiceDate,
    // supplierInvoiceAmount, currencyCode, documentNumber and supplierInvoiceNumber on
    // this externally-reachable endpoint, which has no aggregate-shape guard of its own.
    // @Sanitize's wrapper is a plain (non-async) function: sanitizeRecord throws
    // SYNCHRONOUSLY, before the async main() body ever runs — assert with a thunk,
    // not `rejects`, or the throw escapes before `.rejects` attaches.
    expect(() =>
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        currencyCode: 'EURO', // char(3) — 4 chars, rejected by CharTypeHandler
        files: [buildResolvedFilePayload()],
      }),
    ).toThrow(BadRequestException);

    expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    expect(receptionService.main).not.toHaveBeenCalled();
  });

  it('deletes the just-uploaded blob when receptionService.main throws after a successful upload', async () => {
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    fileManager.deleteFile.mockResolvedValue(undefined);
    const createError = new Error('persistence failed');
    receptionService.main.mockRejectedValue(createError);

    await expect(
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        files: [buildResolvedFilePayload()],
      }),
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
    fileManager.uploadFiles.mockResolvedValue([uploadedFile]);
    const enqueueError = new Error('redis went away');
    fileManager.deleteFile.mockResolvedValue(undefined);
    receptionService.main.mockRejectedValue(enqueueError);

    await expect(
      handler.main({
        id: DOCUMENT_ID,
        tenantId: TENANT_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        files: [buildResolvedFilePayload()],
      }),
    ).rejects.toBe(enqueueError);

    expect(fileManager.deleteFile).toHaveBeenCalledWith(
      expect.objectContaining({ filename: uploadedFile.filename, visibility: 'private' }),
    );
  });
});
