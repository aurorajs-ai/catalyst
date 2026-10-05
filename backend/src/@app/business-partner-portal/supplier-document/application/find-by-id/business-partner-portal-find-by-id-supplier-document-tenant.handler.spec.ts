// BR-BPP-SUPPLIER-DOCUMENT-004 (case 9): the tenant find-by-id read signs `file.url` per read.
// The tenant scoping itself is NOT decided here — `@TenantConstraint` composes the constraint on
// the transport (see `business-partner-portal-supplier-document-tenant-isolation.spec.ts`); this
// handler must hand the constraint it receives to the standard find-by-id service untouched.
//
// Gotcha (catalyst-backend-testing): `@Format` fires INSIDE TestingModule on every `main()` call;
// the supplier-document `file` is a plain `jsonb` field with no masking rule, so it passes through.
import { BusinessPartnerPortalSupplierDocumentStatusEnum, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler } from './business-partner-portal-find-by-id-supplier-document-tenant.handler.js';

const DOCUMENT_ID = 'doc-uuid-4444';
const account = {} as IamAccount;
const handlerMeta = { timezone: 'UTC' };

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

describe('BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler', () => {
  let handler: BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler;
  const findByIdService = { main: vi.fn() };
  const signedUrl = { signReadUrl: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler,
        {
          provide: BusinessPartnerPortalFindSupplierDocumentByIdService,
          useValue: findByIdService,
        },
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler);
  });

  it('delegates to the standard find-by-id service with the id and the received constraint, and signs file.url', async () => {
    const constraint = { where: { tenantId: { in: ['tenant-a'] } } };
    findByIdService.main.mockResolvedValue({
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      file: privateFile,
    });
    signedUrl.signReadUrl.mockReturnValue(`${privateFile.url}?exp=123&sig=abc`);

    const result = await handler.main(account, DOCUMENT_ID, constraint, handlerMeta);

    expect(findByIdService.main).toHaveBeenCalledWith(DOCUMENT_ID, constraint, handlerMeta);
    expect(signedUrl.signReadUrl).toHaveBeenCalledWith(privateFile.url, expect.any(Number));
    expect(result.file.url).toBe(`${privateFile.url}?exp=123&sig=abc`);
    expect(result.file.url).not.toBe(privateFile.url);
  });

  it('omits the internal notes from the result even when the service returns them', async () => {
    findByIdService.main.mockResolvedValue({
      id: DOCUMENT_ID,
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
      notes: 'internal remark',
      file: privateFile,
    });
    signedUrl.signReadUrl.mockReturnValue(`${privateFile.url}?exp=123&sig=abc`);

    const result = await handler.main(account, DOCUMENT_ID, undefined, handlerMeta);

    expect('notes' in result).toBe(false);
    expect(result.id).toBe(DOCUMENT_ID);
  });

  it('throws NotFoundException without signing when the service finds nothing (absent or out of scope)', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(account, 'missing', undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
  });

  it('propagates a signing error and never returns the unsigned url (fail-closed)', async () => {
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

    await expect(handler.main(account, DOCUMENT_ID, undefined, handlerMeta)).rejects.toThrow(
      signingError,
    );
  });

  // Tenant reads are exposed to supplier accounts and `@TenantConstraint` scopes only the root
  // `where`: nested relations are not tenant-scoped, so they must be rejected, never stripped.
  it.each<[string, unknown]>([
    ['constraint.relations', { relations: { legalEntity: true } }],
    ['constraint.include', { include: { legalEntity: true } }],
    [
      'constraint.where relation filter (IBAN oracle)',
      {
        where: {
          legalEntity: {
            businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } },
          },
        },
      },
    ],
    ['constraint.order dot-path', { order: [{ field: 'legalEntity.name', dir: 'asc' }] }],
    ['a non-object constraint', 'not-an-object'],
  ])('rejects %s with a 400 and never calls the service', async (_label, constraint) => {
    const call = handler.main(account, DOCUMENT_ID, constraint as never, handlerMeta);

    await expect(call).rejects.toThrow(BadRequestException);
    await expect(call).rejects.toMatchObject({
      response: { translation: 'businessPartnerPortal.error.tenantReadStatementNotAllowed' },
    });
    expect(findByIdService.main).not.toHaveBeenCalled();
    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
  });
});
