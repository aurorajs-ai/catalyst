import { IAG7_SFTP_CUSTOM_FIELD_GROUP } from '@app/iag7/sftp/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  TOOLS_CUSTOM_FIELD_SEEDER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';
import { iag7SftpPurchaseInvoiceArchiverBindings } from './iag7-purchase-invoice-archiver.bindings.js';

describe('iag7SftpPurchaseInvoiceArchiverBindings', () => {
  const seeder = { seedGroup: vi.fn().mockResolvedValue(true) };
  const valueStore = { readByKey: vi.fn() };

  const build = () =>
    Test.createTestingModule({
      providers: [
        ...iag7SftpPurchaseInvoiceArchiverBindings,
        { provide: TOOLS_CUSTOM_FIELD_SEEDER, useValue: seeder },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
      ],
    }).compile();

  beforeEach(() => vi.clearAllMocks());

  it('binds the archive port to the SFTP adapter, which declares the archive enabled', async () => {
    const moduleRef = await build();

    const archiver = moduleRef.get(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER);

    expect(archiver).toBeInstanceOf(Iag7PurchaseInvoiceArchiverAdapter);
    expect(archiver.isEnabled).toBe(true);
  });

  it('seeds the SFTP custom field group once when the application initializes', async () => {
    const moduleRef = await build();

    await moduleRef.init();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(1);
    expect(seeder.seedGroup.mock.calls[0]![0]).toBe(IAG7_SFTP_CUSTOM_FIELD_GROUP);
  });
});
