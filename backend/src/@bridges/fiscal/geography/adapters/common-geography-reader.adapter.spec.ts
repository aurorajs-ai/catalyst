import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonFindAdministrativeAreaLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { CommonFindCountryHandler } from '@app/common/country/index.js';

import { CommonGeographyReaderAdapter } from './common-geography-reader.adapter.js';

describe('CommonGeographyReaderAdapter', () => {
  let adapter: CommonGeographyReaderAdapter;
  const findCountryHandler = { main: vi.fn() };
  const findAdministrativeAreaLevel1Handler = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        CommonGeographyReaderAdapter,
        { provide: CommonFindCountryHandler, useValue: findCountryHandler },
        {
          provide: CommonFindAdministrativeAreaLevel1Handler,
          useValue: findAdministrativeAreaLevel1Handler,
        },
      ],
    }).compile();

    adapter = moduleRef.get(CommonGeographyReaderAdapter);
  });

  it('returns the country id when the iso3166Alpha2 code exists', async () => {
    findCountryHandler.main.mockResolvedValue({ id: 'country-es' });

    const result = await adapter.findCountryByIso3166Alpha2('ES');

    expect(findCountryHandler.main).toHaveBeenCalledWith({
      where: { iso3166Alpha2: { eq: 'ES' } },
    });
    expect(result).toEqual({ id: 'country-es' });
  });

  it('returns null when the country is not found, without throwing', async () => {
    findCountryHandler.main.mockRejectedValue(new NotFoundException('CommonCountry not found'));

    const result = await adapter.findCountryByIso3166Alpha2('XX');

    expect(result).toBeNull();
  });

  it('rethrows an error that is not NotFoundException', async () => {
    findCountryHandler.main.mockRejectedValue(new Error('db down'));

    await expect(adapter.findCountryByIso3166Alpha2('ES')).rejects.toThrow('db down');
  });

  it('returns the area id when the region code exists', async () => {
    findAdministrativeAreaLevel1Handler.main.mockResolvedValue({
      id: 'area-es-cn',
      countryId: 'country-es',
    });

    const result = await adapter.findAdministrativeAreaLevel1ByCode('ES-CN');

    expect(findAdministrativeAreaLevel1Handler.main).toHaveBeenCalledWith({
      where: { code: { eq: 'ES-CN' } },
    });
    expect(result).toEqual({ id: 'area-es-cn' });
  });

  it('returns null when the region is not found, without throwing', async () => {
    findAdministrativeAreaLevel1Handler.main.mockRejectedValue(
      new NotFoundException('CommonAdministrativeAreaLevel1 not found'),
    );

    const result = await adapter.findAdministrativeAreaLevel1ByCode('XX-YY');

    expect(result).toBeNull();
  });
});
