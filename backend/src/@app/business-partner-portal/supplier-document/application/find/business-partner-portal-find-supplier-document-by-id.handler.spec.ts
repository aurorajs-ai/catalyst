// TDD — RED phase for the `#region customizations` read-signing added to the
// @aurora-catalyst-generated BusinessPartnerPortalFindSupplierDocumentByIdHandler.
//
// BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS private.
// The persisted `file.url` is the canonical UNSIGNED reference (D2); this
// handler signs it via the cross-BC STORAGE_ACCOUNT_SIGNED_URL port, with a
// short TTL, before returning — the raw unsigned reference must never leak.
//
// Gotcha (catalyst-backend-testing): `@Format` fires INSIDE TestingModule on
// every `handler.main()` call. `BusinessPartnerPortalSupplierDocumentFieldSchema`
// declares `file` as a plain `jsonb` field with no masking rule, so `@Format`
// passes it through — the assertions below check the signed url AFTER format.
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalFindSupplierDocumentByIdHandler } from './business-partner-portal-find-supplier-document-by-id.handler.js';

const DOCUMENT_ID = 'doc-uuid-3333';

const privateFile = {
  id: 'file-uuid-3333',
  originFilename: 'invoice.pdf',
  filename: 'invoice.pdf',
  mimetype: 'application/pdf',
  extension: '.pdf',
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
  isUploaded: true,
  visibility: 'private' as const,
  url: '/api/storage-account/file-manager/private/business-partner-portal/supplier-document/invoice.pdf',
};

describe('BusinessPartnerPortalFindSupplierDocumentByIdHandler', () => {
  let handler: BusinessPartnerPortalFindSupplierDocumentByIdHandler;
  const findByIdService = { main: vi.fn() };
  const signedUrl = { signReadUrl: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalFindSupplierDocumentByIdHandler,
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalFindSupplierDocumentByIdHandler);
  });

  it('returns file.url signed via the STORAGE_ACCOUNT_SIGNED_URL port, never the raw unsigned reference', async () => {
    findByIdService.main.mockResolvedValue({
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      file: privateFile,
    });
    signedUrl.signReadUrl.mockReturnValue(`${privateFile.url}?exp=123&sig=abc`);

    const result = await handler.main(DOCUMENT_ID, undefined, { timezone: 'UTC' });

    expect(signedUrl.signReadUrl).toHaveBeenCalledWith(privateFile.url, expect.any(Number));
    expect(result.file.url).toBe(`${privateFile.url}?exp=123&sig=abc`);
    expect(result.file.url).not.toBe(privateFile.url);
  });

  it('propagates a signing error and never returns the raw/unsigned url (fail-closed)', async () => {
    findByIdService.main.mockResolvedValue({
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      file: privateFile,
    });
    const signingError = new Error(
      'STORAGE_ACCOUNT_SIGNING_SECRET is not configured (fail-closed).',
    );
    signedUrl.signReadUrl.mockImplementation(() => {
      throw signingError;
    });

    await expect(handler.main(DOCUMENT_ID, undefined, { timezone: 'UTC' })).rejects.toThrow(
      signingError,
    );
  });

  it('does NOT attempt to sign when the document has no file', async () => {
    findByIdService.main.mockResolvedValue({
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD,
      file: null,
    });

    const result = await handler.main(DOCUMENT_ID, undefined, { timezone: 'UTC' });

    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
    expect(result.file).toBeNull();
  });

  it('throws NotFoundException when the document does not exist and never signs', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing', undefined, undefined)).rejects.toThrow(NotFoundException);
    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
  });
});
