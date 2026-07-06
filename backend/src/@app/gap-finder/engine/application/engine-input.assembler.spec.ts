import { GapFinderGetAnalystEstimatesHandler } from '@app/gap-finder/analyst-estimate';
import { GapFinderGetAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { GapFinderFindCompanyHandler, GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import { GAP_FINDER_PROFILE_PROVIDER } from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHash } from 'crypto';
import { EngineInputAssembler } from './engine-input.assembler';
import { CompanyNotIngestedError, MissingMarketSnapshotError } from './engine.errors';

const TARGET_ID = 'company-aapl';
const PEER_B_ID = 'company-b';
const PEER_C_ID = 'company-c';

describe('EngineInputAssembler', () => {
  let assembler: EngineInputAssembler;

  const findCompanyHandler = { main: jest.fn() };
  const getCompaniesHandler = { main: jest.fn() };
  const getAnnualFinancialsHandler = { main: jest.fn() };
  const getAnalystEstimatesHandler = { main: jest.fn() };
  const getPeerGroupsHandler = { main: jest.fn() };
  const getStudiesHandler = { main: jest.fn() };
  const getFxRatesHandler = { main: jest.fn() };
  const getHistoricalPricesHandler = { main: jest.fn() };
  const profileProvider = { getProfile: jest.fn() };
  const configService = { get: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        EngineInputAssembler,
        { provide: GapFinderFindCompanyHandler, useValue: findCompanyHandler },
        { provide: GapFinderGetCompaniesHandler, useValue: getCompaniesHandler },
        { provide: GapFinderGetAnnualFinancialsHandler, useValue: getAnnualFinancialsHandler },
        { provide: GapFinderGetAnalystEstimatesHandler, useValue: getAnalystEstimatesHandler },
        { provide: GapFinderGetPeerGroupsHandler, useValue: getPeerGroupsHandler },
        { provide: GapFinderGetStudiesHandler, useValue: getStudiesHandler },
        { provide: GapFinderGetFxRatesHandler, useValue: getFxRatesHandler },
        { provide: GapFinderGetHistoricalPricesHandler, useValue: getHistoricalPricesHandler },
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    assembler = moduleRef.get(EngineInputAssembler);

    // Default fixture: AAPL target + 2 active peers, financials on both sides of 2019-03-31.
    // Every company reports in USD by default — the same-currency short-circuit means most
    // existing tests never touch the FX lookup at all.
    findCompanyHandler.main.mockResolvedValue({
      id: TARGET_ID,
      ticker: 'AAPL',
      reportingCurrency: 'USD',
    });
    getPeerGroupsHandler.main.mockResolvedValue([
      { peerCompanyId: PEER_B_ID, isActive: true },
      { peerCompanyId: PEER_C_ID, isActive: true },
    ]);
    getCompaniesHandler.main.mockResolvedValue([
      { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'USD' },
      { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
    ]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      // Drizzle numeric columns come back as STRINGS — the assembler must coerce.
      {
        companyId: TARGET_ID,
        fiscalYear: 2018,
        revenue: '100.00',
        ebitda: '20.00',
        filingDate: '2018-11-05T00:00:00.000Z',
        fiscalPeriodEnd: '2018-09-29T00:00:00.000Z',
      },
      {
        companyId: TARGET_ID,
        fiscalYear: 2019,
        revenue: '110.00',
        ebitda: '22.00',
        filingDate: '2019-10-31T00:00:00.000Z',
        fiscalPeriodEnd: '2019-09-28T00:00:00.000Z',
      },
      {
        companyId: TARGET_ID,
        fiscalYear: 2017,
        revenue: '90.00',
        ebitda: '18.00',
        filingDate: null,
        fiscalPeriodEnd: null,
      },
      {
        companyId: PEER_B_ID,
        fiscalYear: 2018,
        revenue: '200.00',
        ebitda: '40.00',
        filingDate: '2018-08-03T00:00:00.000Z',
        fiscalPeriodEnd: '2018-06-30T00:00:00.000Z',
      },
      {
        companyId: PEER_B_ID,
        fiscalYear: 2019,
        revenue: '210.00',
        ebitda: '42.00',
        filingDate: '2019-08-01T00:00:00.000Z',
        fiscalPeriodEnd: '2019-06-30T00:00:00.000Z',
      },
      {
        companyId: PEER_C_ID,
        fiscalYear: 2018,
        revenue: '300.00',
        ebitda: '60.00',
        filingDate: '2019-02-05T00:00:00.000Z',
        fiscalPeriodEnd: '2018-12-31T00:00:00.000Z',
      },
    ]);
    getAnalystEstimatesHandler.main.mockResolvedValue([
      {
        companyId: TARGET_ID,
        targetFiscalYear: 2019,
        estimateDate: '2018-06-01T00:00:00.000Z',
        epsEstimate: '5.0000',
        revenueEstimate: '115.00',
      },
      {
        companyId: TARGET_ID,
        targetFiscalYear: 2020,
        estimateDate: '2019-06-01T00:00:00.000Z',
        epsEstimate: '6.0000',
        revenueEstimate: '125.00',
      },
    ]);
    getStudiesHandler.main.mockResolvedValue([]);
    getFxRatesHandler.main.mockResolvedValue([]);
    // No persisted historical price by default — asOf tests that need one set it up explicitly.
    getHistoricalPricesHandler.main.mockResolvedValue([]);
    configService.get.mockImplementation((_key: string, defaultValue: unknown) => defaultValue);
    profileProvider.getProfile.mockImplementation((assetId: { ticker: string }) =>
      Promise.resolve({
        assetId,
        price: assetId.ticker === 'AAPL' ? 220 : 100,
        marketCap: assetId.ticker === 'AAPL' ? 3_000_000 : 1_000_000,
      }),
    );
  });

  describe('live mode (no asOfDate)', () => {
    it('assembles the full input: target + peers with coerced numbers and live snapshots', async () => {
      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      expect(assembly.companyId).toBe(TARGET_ID);
      expect(assembly.engineInput.target.ticker).toBe('AAPL');
      expect(assembly.engineInput.target.marketSnapshot).toMatchObject({
        price: 220,
        marketCap: 3_000_000,
      });
      // numeric strings coerced to numbers
      const fy2019 = assembly.engineInput.target.annualFinancials.find(
        (p) => p.fiscalYear === 2019,
      );
      expect(fy2019!.revenue).toBe(110);
      expect(fy2019!.ebitda).toBe(22);
      // live mode: the null-filingDate 2017 row IS included (no knowledge-date filter)
      expect(assembly.engineInput.target.annualFinancials.map((p) => p.fiscalYear).sort()).toEqual([
        2017, 2018, 2019,
      ]);
      expect(assembly.engineInput.peers.map((p) => p.ticker).sort()).toEqual(['GOOGL', 'MSFT']);
      expect(assembly.degradation.nullFilingDateExcludedCount).toBe(0);
      expect(assembly.degradation.peersWithoutSnapshot).toEqual([]);
    });

    it('normalizes the ticker to uppercase before resolving the company', async () => {
      await assembler.assemble({ ticker: 'aapl' });

      expect(findCompanyHandler.main).toHaveBeenCalledWith(
        { where: { ticker: { eq: 'AAPL' } } },
        undefined,
        undefined,
      );
    });

    it('computes peerGroupHash as sha1 of the sorted active peer tickers', async () => {
      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const expected = createHash('sha1').update('GOOGL,MSFT').digest('hex');
      expect(assembly.engineInput.peerGroupHash).toBe(expected);
    });

    it('degrades (not aborts) a peer whose live profile fails, with price-0 snapshot', async () => {
      profileProvider.getProfile.mockImplementation((assetId: { ticker: string }) => {
        if (assetId.ticker === 'MSFT') {
          return Promise.reject(new Error('profile down'));
        }
        return Promise.resolve({ assetId, price: 100, marketCap: 1_000_000 });
      });

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      expect(msft.marketSnapshot.price).toBe(0);
      expect(assembly.degradation.peersWithoutSnapshot).toEqual(['MSFT']);
    });

    it('maps the latest previous study into a StudyDeltaSnapshot read from fullReport markers', async () => {
      getStudiesHandler.main.mockResolvedValue([
        {
          id: 'study-1',
          studyDate: '2025-01-15T00:00:00.000Z',
          price: '200.0000',
          compositeScore: '0.1200',
          verdict: 'OVERVALUED',
          upsideBasePct: '-5.0000',
          fullReport: {
            peers: { hash: 'prev-hash' },
            appendix: { latest_fiscal_year_used: 2018, latest_vintage_date_used: '2018-06-01' },
          },
        },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      expect(assembly.previousStudyId).toBe('study-1');
      expect(assembly.engineInput.previousStudy).toMatchObject({
        price: 200,
        compositeScore: 0.12,
        verdict: 'OVERVALUED',
        upsideBasePct: -5,
        peerGroupHash: 'prev-hash',
        latestFiscalYearUsed: 2018,
        latestVintageDateUsed: '2018-06-01',
      });
    });

    it('yields a null previousStudy for the first study of a ticker', async () => {
      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      expect(assembly.engineInput.previousStudy).toBeNull();
      expect(assembly.previousStudyId).toBeNull();
    });

    it('throws CompanyNotIngestedError when the company row does not exist', async () => {
      findCompanyHandler.main.mockRejectedValue(new NotFoundException());

      await expect(assembler.assemble({ ticker: 'GHOST' })).rejects.toThrow(
        CompanyNotIngestedError,
      );
    });
  });

  describe('asOfDate mode (point-in-time)', () => {
    const asOfRequest = {
      ticker: 'AAPL',
      asOfDate: '2019-03-31',
      marketSnapshot: { price: 50, marketCap: 800_000 },
    };

    it('includes only rows filed on or before asOfDate (DoD literal: filings on both sides)', async () => {
      const assembly = await assembler.assemble(asOfRequest);

      // target: 2018 filed 2018-11-05 (kept), 2019 filed 2019-10-31 (excluded), 2017 null (excluded)
      expect(assembly.engineInput.target.annualFinancials.map((p) => p.fiscalYear)).toEqual([2018]);
      // peer B: 2018 filed 2018-08-03 kept, 2019 filed 2019-08-01 excluded
      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      expect(msft.annualFinancials.map((p) => p.fiscalYear)).toEqual([2018]);
      // peer C: 2018 filed 2019-02-05 ≤ 2019-03-31 kept
      const googl = assembly.engineInput.peers.find((p) => p.ticker === 'GOOGL')!;
      expect(googl.annualFinancials.map((p) => p.fiscalYear)).toEqual([2018]);
    });

    it('excludes null-filingDate rows and counts them as degradation', async () => {
      const assembly = await assembler.assemble(asOfRequest);

      expect(assembly.degradation.nullFilingDateExcludedCount).toBe(1); // target's 2017 row
    });

    it('filters vintages by estimateDate ≤ asOfDate', async () => {
      const assembly = await assembler.assemble(asOfRequest);

      // 2018-06-01 kept; 2019-06-01 (after 2019-03-31) excluded
      expect(assembly.engineInput.target.estimateVintages.map((v) => v.targetFiscalYear)).toEqual([
        2019,
      ]);
    });

    it('uses the caller-provided market snapshot as an OVERRIDE — it wins over historical price and short-circuits the lookup entirely (D5)', async () => {
      const assembly = await assembler.assemble(asOfRequest);

      expect(assembly.engineInput.target.marketSnapshot).toMatchObject({
        price: 50,
        marketCap: 800_000,
      });
      expect(profileProvider.getProfile).not.toHaveBeenCalled();
      expect(getHistoricalPricesHandler.main).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ companyId: { eq: TARGET_ID } }),
        }),
        undefined,
        undefined,
      );
    });

    it('selects the previous study point-in-time (studyDate ≤ asOfDate)', async () => {
      await assembler.assemble(asOfRequest);

      expect(getStudiesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            companyId: { eq: TARGET_ID },
            studyDate: { lte: '2019-03-31' },
          }),
        }),
        undefined,
        undefined,
      );
    });

    it('excludes vintages with a null estimateDate instead of throwing (mirrors the null-filingDate branch)', async () => {
      getAnalystEstimatesHandler.main.mockResolvedValue([
        {
          companyId: TARGET_ID,
          targetFiscalYear: 2099,
          estimateDate: null,
          epsEstimate: '9.0000',
          revenueEstimate: '999.00',
        },
        {
          companyId: TARGET_ID,
          targetFiscalYear: 2019,
          estimateDate: '2018-06-01T00:00:00.000Z',
          epsEstimate: '5.0000',
          revenueEstimate: '115.00',
        },
      ]);

      const assembly = await assembler.assemble(asOfRequest);

      expect(assembly.engineInput.target.estimateVintages.map((v) => v.targetFiscalYear)).toEqual([
        2019,
      ]);
    });
  });

  describe('asOf historical-price snapshot resolution (add-gap-finder-historical-price, design D4-D6 — replaces the Fase 3 price-0 wiring)', () => {
    const asOfDate = '2019-03-31';

    function mockHistoricalByCompany(
      rowsByCompanyId: Record<string, { priceDate: string; close: string; marketCap?: string }[]>,
    ) {
      getHistoricalPricesHandler.main.mockImplementation((queryStatement) => {
        const companyId = queryStatement?.where?.companyId?.eq;
        return Promise.resolve(rowsByCompanyId[companyId] ?? []);
      });
    }

    it('resolves the TARGET market snapshot from historical-price (priceDate ≤ asOfDate) when no caller override is given (D5)', async () => {
      mockHistoricalByCompany({
        [TARGET_ID]: [
          { priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400', marketCap: '900000.00' },
        ],
      });

      const assembly = await assembler.assemble({ ticker: 'AAPL', asOfDate });

      expect(assembly.engineInput.target.marketSnapshot).toEqual({
        price: 188.74,
        marketCap: 900000,
      });
      expect(getHistoricalPricesHandler.main).toHaveBeenCalledWith(
        {
          where: { companyId: { eq: TARGET_ID }, priceDate: { lte: asOfDate } },
          order: [{ field: 'priceDate', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );
    });

    it('a Saturday asOfDate resolves via priceDate ≤ asOfDate — the mock DB query itself enforces the business-day rule (D4), the assembler just forwards it', async () => {
      // 2019-03-30 is a Saturday; the persisted business day is Friday 2019-03-29 (design D4,
      // same discipline as resolveFxRate). The query itself is what enforces `lte` + `desc` +
      // `limit 1` — the assembler trusts the first row back, exactly like the FX lookup.
      mockHistoricalByCompany({
        [TARGET_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400' }],
      });

      const assembly = await assembler.assemble({ ticker: 'AAPL', asOfDate: '2019-03-30' });

      expect(assembly.engineInput.target.marketSnapshot.price).toBe(188.74);
      expect(getHistoricalPricesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ priceDate: { lte: '2019-03-30' } }),
        }),
        undefined,
        undefined,
      );
    });

    it('does NOT reject asOfDate without a marketSnapshot when a historical price is resolvable — relaxes Fase 3 D2 (D5)', async () => {
      mockHistoricalByCompany({
        [TARGET_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400' }],
      });

      await expect(assembler.assemble({ ticker: 'AAPL', asOfDate })).resolves.toMatchObject({
        engineInput: { target: { marketSnapshot: { price: 188.74 } } },
      });
    });

    it('still throws MissingMarketSnapshotError when the target has NEITHER an override NOR a resolvable historical price (D5)', async () => {
      // getHistoricalPricesHandler default mock (beforeEach) resolves [] — no coverage at all.
      await expect(assembler.assemble({ ticker: 'AAPL', asOfDate })).rejects.toThrow(
        MissingMarketSnapshotError,
      );
    });

    it('a peer with a historical-price row resolves a REAL snapshot instead of degrading (D5/D6)', async () => {
      mockHistoricalByCompany({
        [TARGET_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400' }],
        [PEER_B_ID]: [
          { priceDate: '2019-03-29T00:00:00.000Z', close: '112.5300', marketCap: '850000.00' },
        ],
        // PEER_C has no row — degrades honestly (asserted in the next test).
      });

      const assembly = await assembler.assemble({ ticker: 'AAPL', asOfDate });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      expect(msft.marketSnapshot).toEqual({ price: 112.53, marketCap: 850000 });
      expect(assembly.degradation.peersWithoutSnapshot).not.toContain('MSFT');
    });

    it('a peer with NO historical-price row is annotated in peersWithoutSnapshot — the sentinel {price:0} is a flag, never a fabricated price (D6)', async () => {
      mockHistoricalByCompany({
        [TARGET_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400' }],
        [PEER_B_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '112.5300' }],
        // PEER_C (GOOGL) has no row.
      });

      const assembly = await assembler.assemble({ ticker: 'AAPL', asOfDate });

      const googl = assembly.engineInput.peers.find((p) => p.ticker === 'GOOGL')!;
      expect(googl.marketSnapshot.price).toBe(0);
      expect(assembly.degradation.peersWithoutSnapshot).toEqual(['GOOGL']);
      // MSFT DID resolve — the annotation is specific, not "every peer" like Fase 3.
      expect(assembly.degradation.peersWithoutSnapshot).not.toContain('MSFT');
    });

    it('queries historical-price scoped by the PEER company id, not the target (D4)', async () => {
      mockHistoricalByCompany({
        [TARGET_ID]: [{ priceDate: '2019-03-29T00:00:00.000Z', close: '188.7400' }],
      });

      await assembler.assemble({ ticker: 'AAPL', asOfDate });

      expect(getHistoricalPricesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ companyId: { eq: PEER_B_ID } }),
        }),
        undefined,
        undefined,
      );
      expect(getHistoricalPricesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ companyId: { eq: PEER_C_ID } }),
        }),
        undefined,
        undefined,
      );
    });

    it('the live path (no asOfDate) never queries historical-price — the ProfileProvider stays the only live source (D10)', async () => {
      await assembler.assemble({ ticker: 'AAPL' });

      expect(getHistoricalPricesHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('point-in-time FX resolution (Fase 2b, design D2-D3)', () => {
    it('propagates company currency and short-circuits fxRate=1 for a same-currency company — no FX lookup at all', async () => {
      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      expect(assembly.engineInput.target.currency).toBe('USD');
      const fy2019 = assembly.engineInput.target.annualFinancials.find(
        (p) => p.fiscalYear === 2019,
      )!;
      expect(fy2019.currency).toBe('USD');
      expect(fy2019.fxRate).toBe(1);
      expect(getFxRatesHandler.main).not.toHaveBeenCalled();
    });

    it('sources currency from the annual-financial row reportedCurrency, NOT company.reportingCurrency — the D10 amendment for ADRs (SONY/TSM: company.reportingCurrency=USD is the quote currency, reportedCurrency=JPY is the real statement currency)', async () => {
      // company.reportingCurrency stays USD (as FMP profile.currency reports it for an ADR),
      // but the annual-financial rows carry the authoritative per-statement reportedCurrency.
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'SONY', reportingCurrency: 'USD' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      getAnnualFinancialsHandler.main.mockResolvedValue([
        {
          companyId: TARGET_ID,
          fiscalYear: 2019,
          revenue: '110.00',
          ebitda: '22.00',
          filingDate: '2019-10-31T00:00:00.000Z',
          fiscalPeriodEnd: '2019-09-28T00:00:00.000Z',
        },
        {
          companyId: PEER_B_ID,
          fiscalYear: 2018,
          revenue: '200.00',
          ebitda: '40.00',
          filingDate: '2018-08-03T00:00:00.000Z',
          fiscalPeriodEnd: '2018-06-30T00:00:00.000Z',
          reportedCurrency: 'JPY',
        },
        {
          companyId: PEER_B_ID,
          fiscalYear: 2019,
          revenue: '210.00',
          ebitda: '42.00',
          filingDate: '2019-08-01T00:00:00.000Z',
          fiscalPeriodEnd: '2019-06-30T00:00:00.000Z',
          reportedCurrency: 'JPY',
        },
      ]);
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'JPY', quoteCurrency: 'USD', rateDate: '2019-06-28', rate: '0.00920000' },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const sony = assembly.engineInput.peers.find((p) => p.ticker === 'SONY')!;
      const fy2019 = sony.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.currency).toBe('JPY');
      expect(fy2019.fxRate).toBe(0.0092);
      expect(getFxRatesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ baseCurrency: { eq: 'JPY' } }),
        }),
        undefined,
        undefined,
      );
    });

    it('falls back to company.reportingCurrency when a row has no reportedCurrency of its own (older backfills)', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      // Default fixture rows for PEER_B carry no reportedCurrency at all.
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2019-06-28', rate: '1.13500000' },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      const fy2019 = msft.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.currency).toBe('EUR');
    });

    it('resolves the fxRate for a foreign-currency peer via the MOST RECENT rateDate ≤ fiscalPeriodEnd', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2019-06-28', rate: '1.13500000' },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      const fy2019 = msft.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.currency).toBe('EUR');
      expect(fy2019.fxRate).toBe(1.135);
      expect(getFxRatesHandler.main).toHaveBeenCalledWith(
        {
          where: {
            baseCurrency: { eq: 'EUR' },
            quoteCurrency: { eq: 'USD' },
            rateDate: { lte: '2019-06-30' },
          },
          order: [{ field: 'rateDate', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );
    });

    it('a weekend fiscal close still resolves via ≤ — the assembler does not require an exact date match', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      // Friday's rate — the mock DB query itself enforces `lte`; the assembler just forwards it
      // and trusts the FIRST row back (order desc, limit 1) as "the most recent on or before".
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2019-06-28', rate: '1.13500000' },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      const fy2019 = msft.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.fxRate).toBe(1.135);
    });

    it('composes asOfDate with fiscal close — the lookup cutoff is min(fiscalPeriodEnd, asOfDate), never a later date', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2018-06-29', rate: '1.16800000' },
      ]);

      // asOfDate (2019-03-31) is EARLIER than PEER_B's 2019 fiscalPeriodEnd (2019-06-30), but that
      // 2019 row is excluded already by the filingDate ≤ asOfDate filter — so only the 2018 point
      // (fiscalPeriodEnd 2018-06-30) survives, and its cutoff is min(2018-06-30, 2019-03-31) = 2018-06-30.
      const assembly = await assembler.assemble({
        ticker: 'AAPL',
        asOfDate: '2019-03-31',
        marketSnapshot: { price: 50, marketCap: 800_000 },
      });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      expect(msft.annualFinancials.map((p) => p.fiscalYear)).toEqual([2018]);
      expect(getFxRatesHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ rateDate: { lte: '2018-06-30' } }),
        }),
        undefined,
        undefined,
      );
    });

    it('a point with no resolvable fxRate is threaded WITHOUT one — no fabricated rate, and it is annotated (D5/FR-18)', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      getFxRatesHandler.main.mockResolvedValue([]); // no coverage for this pair/date

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      const fy2019 = msft.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.currency).toBe('EUR');
      expect(fy2019.fxRate).toBeUndefined();
      expect(assembly.degradation.pointsWithoutFxRate).toEqual(
        expect.arrayContaining([{ ticker: 'MSFT', fiscalYear: 2019 }]),
      );
    });

    it('a point with no fiscalPeriodEnd has no FX anchor date — no lookup, no fabricated rate', async () => {
      getCompaniesHandler.main.mockResolvedValue([
        { id: PEER_B_ID, ticker: 'MSFT', reportingCurrency: 'EUR' },
        { id: PEER_C_ID, ticker: 'GOOGL', reportingCurrency: 'USD' },
      ]);
      getAnnualFinancialsHandler.main.mockResolvedValue([
        {
          companyId: PEER_B_ID,
          fiscalYear: 2019,
          revenue: '210.00',
          filingDate: '2019-08-01T00:00:00.000Z',
          fiscalPeriodEnd: null,
        },
      ]);

      const assembly = await assembler.assemble({ ticker: 'AAPL' });

      const msft = assembly.engineInput.peers.find((p) => p.ticker === 'MSFT')!;
      const fy2019 = msft.annualFinancials.find((p) => p.fiscalYear === 2019)!;
      expect(fy2019.fxRate).toBeUndefined();
      expect(getFxRatesHandler.main).not.toHaveBeenCalled();
    });

    it('reads COMPARISON_CURRENCY from config (default USD)', async () => {
      await assembler.assemble({ ticker: 'AAPL' });

      expect(configService.get).toHaveBeenCalledWith('COMPARISON_CURRENCY', 'USD');
    });
  });
});
