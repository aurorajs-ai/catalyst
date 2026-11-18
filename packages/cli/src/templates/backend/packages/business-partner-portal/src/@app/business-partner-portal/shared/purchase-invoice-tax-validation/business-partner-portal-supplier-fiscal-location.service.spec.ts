import { BusinessPartnerPortalPartnerAddressTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalSupplierFiscalLocationService } from './business-partner-portal-supplier-fiscal-location.service.js';

describe('BusinessPartnerPortalSupplierFiscalLocationService', () => {
  const PARTNER_ID = '22222222-2222-4222-8222-222222222222';
  const IT_ID = '55555555-5555-4555-8555-555555555555';
  const LOMBARDY_ID = '66666666-6666-4666-8666-666666666666';

  const getAddressesService = { main: vi.fn() };
  let service: BusinessPartnerPortalSupplierFiscalLocationService;

  beforeEach(async () => {
    vi.clearAllMocks();
    getAddressesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalSupplierFiscalLocationService,
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddressesService },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalSupplierFiscalLocationService);
  });

  it('reads the active BILLING addresses of the supplier ordered by rowId', async () => {
    await service.main(PARTNER_ID);

    expect(getAddressesService.main).toHaveBeenCalledWith(
      {
        where: {
          businessPartnerId: { eq: PARTNER_ID },
          type: { eq: BusinessPartnerPortalPartnerAddressTypeEnum.BILLING },
          isActive: { eq: true },
        },
        order: [{ field: 'rowId', dir: 'asc' }],
      },
      undefined,
      undefined,
    );
  });

  it('returns the country and territory of the billing address', async () => {
    getAddressesService.main.mockResolvedValue([
      { isPrimary: true, countryId: IT_ID, administrativeAreaLevel1Id: LOMBARDY_ID },
    ]);

    await expect(service.main(PARTNER_ID)).resolves.toEqual({
      countryId: IT_ID,
      administrativeAreaLevel1Id: LOMBARDY_ID,
    });
  });

  it('returns a null territory when the address has none', async () => {
    getAddressesService.main.mockResolvedValue([
      { isPrimary: false, countryId: IT_ID, administrativeAreaLevel1Id: null },
    ]);

    await expect(service.main(PARTNER_ID)).resolves.toEqual({
      countryId: IT_ID,
      administrativeAreaLevel1Id: null,
    });
  });

  it('prefers the primary address over an earlier one', async () => {
    getAddressesService.main.mockResolvedValue([
      { isPrimary: false, countryId: 'other', administrativeAreaLevel1Id: null },
      { isPrimary: true, countryId: IT_ID, administrativeAreaLevel1Id: null },
    ]);

    await expect(service.main(PARTNER_ID)).resolves.toMatchObject({ countryId: IT_ID });
  });

  it('returns null when the supplier has no billing address', async () => {
    await expect(service.main(PARTNER_ID)).resolves.toBeNull();
  });
});
