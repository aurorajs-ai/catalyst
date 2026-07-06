import {
  GapFinderCreateCompanyHandler,
  GapFinderFindCompanyHandler,
} from '@app/gap-finder/company';
import { AssetProfile } from '@app/gap-finder/sources/domain';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IdentityResolver } from './identity-resolver.service';

describe('IdentityResolver', () => {
  let resolver: IdentityResolver;
  const findCompanyHandler = { main: jest.fn() };
  const createCompanyHandler = { main: jest.fn() };
  let loadProfile: jest.Mock;

  const profile: AssetProfile = {
    assetId: { ticker: 'AAPL', cik: '0000320193', isin: 'US0378331005' },
    name: 'Apple Inc.',
    sector: 'Technology',
    industry: 'Consumer Electronics',
    country: 'US',
    fiscalYearEnd: undefined,
    reportingCurrency: 'USD',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    loadProfile = jest.fn().mockResolvedValue(profile);
    const moduleRef = await Test.createTestingModule({
      providers: [
        IdentityResolver,
        { provide: GapFinderFindCompanyHandler, useValue: findCompanyHandler },
        { provide: GapFinderCreateCompanyHandler, useValue: createCompanyHandler },
      ],
    }).compile();

    resolver = moduleRef.get(IdentityResolver);
  });

  it('reuses the existing company found by ticker WITHOUT loading the profile (cached path needs zero source calls)', async () => {
    const existing = { id: 'existing-uuid', ticker: 'AAPL' };
    findCompanyHandler.main.mockResolvedValue(existing);

    const result = await resolver.resolveCompany({ ticker: 'AAPL' }, loadProfile);

    expect(result).toBe(existing);
    expect(findCompanyHandler.main).toHaveBeenCalledWith(
      { where: { ticker: { eq: 'AAPL' } } },
      undefined,
      undefined,
    );
    expect(loadProfile).not.toHaveBeenCalled();
    expect(createCompanyHandler.main).not.toHaveBeenCalled();
  });

  it('creates a new company from the lazily-loaded profile (cik/isin/fiscalYearEnd/reportingCurrency) when none exists (G1)', async () => {
    findCompanyHandler.main.mockRejectedValue(new NotFoundException('GapFinderCompany not found'));
    const created = { id: 'new-uuid', ticker: 'AAPL' };
    createCompanyHandler.main.mockResolvedValue(created);

    const result = await resolver.resolveCompany({ ticker: 'AAPL' }, loadProfile);

    expect(result).toBe(created);
    expect(loadProfile).toHaveBeenCalledTimes(1);
    expect(createCompanyHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.any(String),
        ticker: 'AAPL',
        name: 'Apple Inc.',
        sector: 'Technology',
        industry: 'Consumer Electronics',
        country: 'US',
        cik: '0000320193',
        isin: 'US0378331005',
        reportingCurrency: 'USD',
      }),
      undefined,
    );
  });

  it('propagates any non-NotFoundException error from the find step without creating', async () => {
    const dbError = new Error('connection refused');
    findCompanyHandler.main.mockRejectedValue(dbError);

    await expect(resolver.resolveCompany({ ticker: 'AAPL' }, loadProfile)).rejects.toBe(dbError);
    expect(createCompanyHandler.main).not.toHaveBeenCalled();
    expect(loadProfile).not.toHaveBeenCalled();
  });
});
