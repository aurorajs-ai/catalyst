import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalGetArchivingStatusLegalEntityHandler } from './business-partner-portal-get-archiving-status-legal-entity.handler.js';

describe('BusinessPartnerPortalGetArchivingStatusLegalEntityHandler', () => {
  const buildHandler = async (isEnabled: boolean) => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalGetArchivingStatusLegalEntityHandler,
        {
          provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
          useValue: { isEnabled, archive: vi.fn(), testConnection: vi.fn() },
        },
      ],
    }).compile();

    return moduleRef.get(BusinessPartnerPortalGetArchivingStatusLegalEntityHandler);
  };

  it('reports the archive enabled when the bound adapter is enabled', async () => {
    const handler = await buildHandler(true);

    await expect(handler.main()).resolves.toEqual({ isEnabled: true });
  });

  it('reports the archive disabled when the bound adapter is the empty one', async () => {
    const handler = await buildHandler(false);

    await expect(handler.main()).resolves.toEqual({ isEnabled: false });
  });
});
