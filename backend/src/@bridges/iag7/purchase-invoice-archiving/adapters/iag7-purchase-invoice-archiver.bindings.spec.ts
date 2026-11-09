import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { TOOLS_FILE_STORAGE_WRITER } from '@bridges/tools/file-storage/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';
import { iag7PurchaseInvoiceArchiverBindings } from './iag7-purchase-invoice-archiver.bindings.js';

describe('iag7PurchaseInvoiceArchiverBindings', () => {
  const build = () =>
    Test.createTestingModule({
      providers: [
        ...iag7PurchaseInvoiceArchiverBindings,
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: { main: vi.fn() } },
        {
          provide: TOOLS_FILE_STORAGE_WRITER,
          useValue: { write: vi.fn(), testConnection: vi.fn() },
        },
      ],
    }).compile();

  it('binds the archive port to the IAG7 adapter, which declares the archive enabled', async () => {
    const moduleRef = await build();

    const archiver = moduleRef.get(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER);

    expect(archiver).toBeInstanceOf(Iag7PurchaseInvoiceArchiverAdapter);
    expect(archiver.isEnabled).toBe(true);
  });

  it('provides nothing but the adapter and its binding: no seeder, no SFTP client', () => {
    expect(iag7PurchaseInvoiceArchiverBindings).toHaveLength(2);
  });
});
