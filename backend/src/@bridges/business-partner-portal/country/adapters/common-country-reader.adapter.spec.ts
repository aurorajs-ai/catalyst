import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonFindCountryHandler } from '@app/common/country/index.js';

import { CommonCountryReaderAdapter } from './common-country-reader.adapter.js';

describe('CommonCountryReaderAdapter', () => {
  let adapter: CommonCountryReaderAdapter;
  const findCountryHandler = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        CommonCountryReaderAdapter,
        { provide: CommonFindCountryHandler, useValue: findCountryHandler },
      ],
    }).compile();

    adapter = moduleRef.get(CommonCountryReaderAdapter);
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
});
