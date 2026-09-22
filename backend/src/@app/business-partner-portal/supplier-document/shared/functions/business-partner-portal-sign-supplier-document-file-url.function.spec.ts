// Direct unit test for the shared signing helper (plain function, no DI).
// Extracted from the tenant find-by-id handler spec: this helper is now
// consumed by BOTH the admin and tenant find-by-id handlers, so it is tested
// once here instead of duplicated per-consumer.
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';

import { businessPartnerPortalSignSupplierDocumentFileUrl } from './business-partner-portal-sign-supplier-document-file-url.function.js';

const privateFile = {
  id: 'file-uuid-4444',
  originFilename: 'invoice.pdf',
  filename: 'invoice.pdf',
  mimetype: 'application/pdf',
  extension: '.pdf',
  relativePathSegments: ['business-partner-portal', 'supplier-document'],
  isUploaded: true,
  visibility: 'private' as const,
  url: '/api/storage-account/file-manager/private/business-partner-portal/supplier-document/invoice.pdf',
};

function buildSupplierDocument(
  overrides: Partial<BusinessPartnerPortalSupplierDocument>,
): BusinessPartnerPortalSupplierDocument {
  return {
    id: 'doc-uuid-4444',
    rowId: 1,
    tenantId: 'tenant-uuid-4444',
    businessPartnerId: 'bp-uuid-4444',
    receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.PORTAL,
    status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
    retryCount: 0,
    isArchived: false,
    ...overrides,
  };
}

describe('businessPartnerPortalSignSupplierDocumentFileUrl', () => {
  const signedUrl = { signReadUrl: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs a PRIVATE file.url via the port and returns the document with the signed url', () => {
    signedUrl.signReadUrl.mockReturnValue(`${privateFile.url}?exp=123&sig=abc`);
    const supplierDocument = buildSupplierDocument({ file: privateFile });

    const result = businessPartnerPortalSignSupplierDocumentFileUrl(
      supplierDocument,
      signedUrl,
      10 * 60 * 1000,
    );

    expect(signedUrl.signReadUrl).toHaveBeenCalledWith(privateFile.url, 10 * 60 * 1000);
    expect(result.file.url).toBe(`${privateFile.url}?exp=123&sig=abc`);
  });

  it('passes through a document with no file untouched, never calling the port', () => {
    const supplierDocument = buildSupplierDocument({
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD,
      file: null,
    });

    const result = businessPartnerPortalSignSupplierDocumentFileUrl(
      supplierDocument,
      signedUrl,
      10 * 60 * 1000,
    );

    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
    expect(result.file).toBeNull();
  });

  it('passes through a PUBLIC (non-private) file untouched, never calling the port', () => {
    // Load-bearing guard: only PRIVATE files are signed. If the `=== private`
    // check were dropped, every file with a url would be signed and this fails.
    const publicFile = { ...privateFile, visibility: 'public' as const };
    const supplierDocument = buildSupplierDocument({ file: publicFile });

    const result = businessPartnerPortalSignSupplierDocumentFileUrl(
      supplierDocument,
      signedUrl,
      10 * 60 * 1000,
    );

    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
    expect(result.file.url).toBe(publicFile.url);
    expect(result).toBe(supplierDocument);
  });

  it('propagates a signing error (fail-closed) and never returns an unsigned url', () => {
    const signingError = new Error('signing failed');
    signedUrl.signReadUrl.mockImplementation(() => {
      throw signingError;
    });
    const supplierDocument = buildSupplierDocument({ file: privateFile });

    expect(() =>
      businessPartnerPortalSignSupplierDocumentFileUrl(supplierDocument, signedUrl, 10 * 60 * 1000),
    ).toThrow(signingError);
  });
});
