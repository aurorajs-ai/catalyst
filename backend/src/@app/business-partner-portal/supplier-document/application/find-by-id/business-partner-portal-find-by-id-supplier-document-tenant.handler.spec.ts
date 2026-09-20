// TDD — RED phase for the `#region customizations` read-signing added to the
// @aurora-catalyst-generated BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler.
//
// NOTE: this handler's find-by-id BUSINESS LOGIC is still an unimplemented
// `@aurora-catalyst-generated` scaffold (`TODO: implement business logic`,
// unconditionally returns `[]`) — implementing it is OUT OF SCOPE for this
// change (design.md excludes the generated read plumbing from TDD; only the
// `#region customizations` this change ADDS is tested). Because the stub
// never returns a populated array, the signing behavior cannot be exercised
// end-to-end through `handler.main()` today.
//
// The shared signing helper `businessPartnerPortalSignSupplierDocumentFileUrl`
// (consumed here AND by the admin find-by-id handler) is unit tested directly
// at its own location:
// `../../shared/functions/business-partner-portal-sign-supplier-document-file-url.function.spec.ts`.
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler } from './business-partner-portal-find-by-id-supplier-document-tenant.handler.js';

describe('BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler', () => {
  let handler: BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler;
  const signedUrl = { signReadUrl: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler,
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler);
  });

  it('resolves with STORAGE_ACCOUNT_SIGNED_URL injected and preserves the (still unimplemented) empty-array scaffold behavior', async () => {
    const result = await handler.main(undefined, undefined, { timezone: 'UTC' });

    expect(result).toEqual([]);
    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
  });
});
