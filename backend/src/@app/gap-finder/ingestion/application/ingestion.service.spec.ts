import {
  GapFinderCreateAnalystEstimateHandler,
  GapFinderGetAnalystEstimatesHandler,
} from '@app/gap-finder/analyst-estimate';
import {
  GapFinderCreateAnnualFinancialHandler,
  GapFinderGetAnnualFinancialsHandler,
  GapFinderUpdateAnnualFinancialByIdHandler,
} from '@app/gap-finder/annual-financial';
import { GapFinderCreateFxRatesHandler, GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import {
  GapFinderCreateHistoricalPricesHandler,
  GapFinderGetHistoricalPricesHandler,
} from '@app/gap-finder/historical-price';
import { GapFinderCreateIngestionQuarantineHandler } from '@app/gap-finder/ingestion-quarantine';
import {
  GapFinderCreatePeerGroupHandler,
  GapFinderGetPeerGroupsHandler,
} from '@app/gap-finder/peer-group';
import {
  CanonicalAnnualFinancials,
  SourceDownError,
  SourceNotFoundError,
} from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_ESTIMATES_PROVIDER,
  GAP_FINDER_FUNDAMENTALS_PROVIDER,
  GAP_FINDER_FX_RATE_PROVIDER,
  GAP_FINDER_HISTORICAL_PRICE_PROVIDER,
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
} from '@app/gap-finder/sources/infrastructure/ports';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { IdentityResolver } from './identity-resolver.service';
import { IngestionService } from './ingestion.service';
import { QUARANTINE_RULE } from './quarantine-rules';

const DAY_MS = 24 * 60 * 60 * 1000;

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

function buildProfile(ticker: string, reportingCurrency = 'USD') {
  return {
    assetId: { ticker, cik: `cik-${ticker}`, isin: `isin-${ticker}` },
    name: `${ticker} Inc.`,
    sector: 'Technology',
    reportingCurrency,
  };
}

function buildFinancials(
  ticker: string,
  years: number[],
  reportedCurrency = 'USD',
): CanonicalAnnualFinancials[] {
  return years.map((fiscalYear) => ({
    assetId: { ticker },
    fiscalYear,
    filingDate: `${fiscalYear + 1}-01-20`,
    fiscalPeriodEnd: `${fiscalYear}-12-31`,
    reportedCurrency,
    source: 'fmp',
    revenue: 100_000_000 * (fiscalYear - 2000),
    ebitda: 30_000_000 * (fiscalYear - 2000),
  }));
}

function buildVintages(ticker: string, targetYears: number[]) {
  return targetYears.map((targetFiscalYear) => ({
    assetId: { ticker },
    targetFiscalYear,
    estimateDate: '2026-07-05',
    source: 'fmp',
    revenueEstimate: 500_000_000,
  }));
}

describe('IngestionService', () => {
  let service: IngestionService;

  const profileProvider = { getProfile: jest.fn() };
  const fundamentalsProvider = { getAnnualFinancials: jest.fn() };
  const estimatesProvider = { getEstimates: jest.fn() };
  const peersProvider = { getPeers: jest.fn() };
  const fxRateProvider = { getFxRate: jest.fn() };
  const identityResolver = { resolveCompany: jest.fn() };
  const getAnnualFinancialsHandler = { main: jest.fn() };
  const createAnnualFinancialHandler = { main: jest.fn() };
  const updateAnnualFinancialByIdHandler = { main: jest.fn() };
  const createAnalystEstimateHandler = { main: jest.fn() };
  const getAnalystEstimatesHandler = { main: jest.fn() };
  const getPeerGroupsHandler = { main: jest.fn() };
  const createPeerGroupHandler = { main: jest.fn() };
  const createIngestionQuarantineHandler = { main: jest.fn() };
  const getFxRatesHandler = { main: jest.fn() };
  const createFxRatesHandler = { main: jest.fn() };
  const historicalPriceProvider = { getPriceSeries: jest.fn() };
  const getHistoricalPricesHandler = { main: jest.fn() };
  const createHistoricalPricesHandler = { main: jest.fn() };
  const configService = { get: jest.fn() };

  function companyFor(ticker: string, reportingCurrency = 'USD') {
    return { id: `company-${ticker}`, ticker, reportingCurrency };
  }

  beforeEach(async () => {
    jest.clearAllMocks();

    // Default happy-path wiring; individual tests override what they need.
    identityResolver.resolveCompany.mockImplementation((assetId) =>
      Promise.resolve(companyFor(assetId.ticker)),
    );
    profileProvider.getProfile.mockImplementation((assetId) =>
      Promise.resolve(buildProfile(assetId.ticker)),
    );
    fundamentalsProvider.getAnnualFinancials.mockImplementation((assetId) =>
      Promise.resolve(buildFinancials(assetId.ticker, [2021, 2022, 2023])),
    );
    estimatesProvider.getEstimates.mockImplementation((assetId) =>
      Promise.resolve(buildVintages(assetId.ticker, [2024, 2025])),
    );
    peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }, { ticker: 'GOOGL' }]);
    // Per-company freshness check AND the group-wide FX re-query share this handler; the default
    // (no override) returns [] for both — the FX step then finds zero pairs and stays a no-op.
    getAnnualFinancialsHandler.main.mockResolvedValue([]);
    getAnalystEstimatesHandler.main.mockResolvedValue([{ id: 'ae-existing' }]); // vintages exist by default
    getPeerGroupsHandler.main.mockResolvedValue([]);
    createAnnualFinancialHandler.main.mockResolvedValue({});
    updateAnnualFinancialByIdHandler.main.mockResolvedValue({});
    createAnalystEstimateHandler.main.mockResolvedValue({});
    createPeerGroupHandler.main.mockResolvedValue({});
    createIngestionQuarantineHandler.main.mockResolvedValue({});
    getFxRatesHandler.main.mockResolvedValue([]);
    createFxRatesHandler.main.mockResolvedValue(true);
    getHistoricalPricesHandler.main.mockResolvedValue([]);
    createHistoricalPricesHandler.main.mockResolvedValue(true);
    configService.get.mockImplementation((_key: string, defaultValue: unknown) => defaultValue);

    const moduleRef = await Test.createTestingModule({
      providers: [
        IngestionService,
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
        { provide: GAP_FINDER_FUNDAMENTALS_PROVIDER, useValue: fundamentalsProvider },
        { provide: GAP_FINDER_ESTIMATES_PROVIDER, useValue: estimatesProvider },
        { provide: GAP_FINDER_PEERS_PROVIDER, useValue: peersProvider },
        { provide: GAP_FINDER_FX_RATE_PROVIDER, useValue: fxRateProvider },
        { provide: GAP_FINDER_HISTORICAL_PRICE_PROVIDER, useValue: historicalPriceProvider },
        { provide: IdentityResolver, useValue: identityResolver },
        { provide: GapFinderGetAnnualFinancialsHandler, useValue: getAnnualFinancialsHandler },
        { provide: GapFinderCreateAnnualFinancialHandler, useValue: createAnnualFinancialHandler },
        {
          provide: GapFinderUpdateAnnualFinancialByIdHandler,
          useValue: updateAnnualFinancialByIdHandler,
        },
        { provide: GapFinderCreateAnalystEstimateHandler, useValue: createAnalystEstimateHandler },
        { provide: GapFinderGetAnalystEstimatesHandler, useValue: getAnalystEstimatesHandler },
        { provide: GapFinderGetPeerGroupsHandler, useValue: getPeerGroupsHandler },
        { provide: GapFinderCreatePeerGroupHandler, useValue: createPeerGroupHandler },
        {
          provide: GapFinderCreateIngestionQuarantineHandler,
          useValue: createIngestionQuarantineHandler,
        },
        { provide: GapFinderGetFxRatesHandler, useValue: getFxRatesHandler },
        { provide: GapFinderCreateFxRatesHandler, useValue: createFxRatesHandler },
        { provide: GapFinderGetHistoricalPricesHandler, useValue: getHistoricalPricesHandler },
        {
          provide: GapFinderCreateHistoricalPricesHandler,
          useValue: createHistoricalPricesHandler,
        },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = moduleRef.get(IngestionService);
  });

  it('ingests target + peers end-to-end: financials created, vintages inserted, peer links persisted', async () => {
    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    // Target + 2 peers, each with 3 financial years and 2 vintages.
    expect(createAnnualFinancialHandler.main).toHaveBeenCalledTimes(9);
    expect(createAnalystEstimateHandler.main).toHaveBeenCalledTimes(6);

    // Peer links: target → each peer, FMP source, active.
    expect(createPeerGroupHandler.main).toHaveBeenCalledTimes(2);
    expect(createPeerGroupHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: 'company-AAPL',
        peerCompanyId: 'company-MSFT',
        source: 'FMP_STOCK_PEERS',
        isActive: true,
      }),
      undefined,
    );

    expect(summary.target).toMatchObject({
      ticker: 'AAPL',
      status: 'ingested',
      ingestedYears: 3,
      estimateRows: 2,
      quarantinedRows: 0,
    });
    expect(summary.peers).toHaveLength(2);
    expect(summary.totals).toEqual({ ingested: 3, cached: 0, quarantined: 0, degraded: 0 });
  });

  it('financial rows carry companyId + filingDate + fiscalPeriodEnd + source + a fresh ingestedAt (G1)', async () => {
    await service.ingestTicker({ ticker: 'AAPL' });

    const firstCreate = createAnnualFinancialHandler.main.mock.calls[0][0];
    expect(firstCreate).toMatchObject({
      id: expect.any(String),
      companyId: 'company-AAPL',
      fiscalYear: 2021,
      filingDate: '2022-01-20',
      fiscalPeriodEnd: '2021-12-31',
      source: 'fmp',
      ingestedAt: expect.any(String),
    });
  });

  it('persists reportedCurrency from the canonical row onto the annual-financial row (D10 amendment — the per-statement, authoritative currency)', async () => {
    fundamentalsProvider.getAnnualFinancials.mockResolvedValue(
      buildFinancials('SONY', [2023], 'JPY'),
    );

    await service.ingestTicker({ ticker: 'SONY' });

    const firstCreate = createAnnualFinancialHandler.main.mock.calls[0][0];
    expect(firstCreate).toMatchObject({ reportedCurrency: 'JPY' });
  });

  it('skips a company whose latest ingestedAt is under 7 days old (no source call, summary cached)', async () => {
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(2) },
    ]);

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(fundamentalsProvider.getAnnualFinancials).not.toHaveBeenCalled();
    expect(estimatesProvider.getEstimates).not.toHaveBeenCalled();
    expect(profileProvider.getProfile).not.toHaveBeenCalled();
    expect(summary.target.status).toBe('cached');
    expect(summary.totals.cached).toBe(1);
  });

  it('a cached target also skips the peers fetch — the links already exist from the prior ingestion (F7)', async () => {
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(2) },
    ]);

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(peersProvider.getPeers).not.toHaveBeenCalled();
    expect(summary.peers).toEqual([]);
  });

  it('a company with fresh financials and ZERO analystEstimate rows is still CACHED — a micro-cap without analysts must not refetch forever (G1)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-ONDS', fiscalYear: 2023, ingestedAt: isoDaysAgo(2) },
    ]);
    getAnalystEstimatesHandler.main.mockResolvedValue([]); // no analysts cover it — legitimate

    const summary = await service.ingestTicker({ ticker: 'ONDS' });

    expect(fundamentalsProvider.getAnnualFinancials).not.toHaveBeenCalled();
    expect(estimatesProvider.getEstimates).not.toHaveBeenCalled();
    expect(summary.target.status).toBe('cached');
  });

  it('a company whose source has no estimates ingests normally with estimateRows 0 (G1)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    estimatesProvider.getEstimates.mockResolvedValue([]);

    const summary = await service.ingestTicker({ ticker: 'ONDS' });

    expect(summary.target).toMatchObject({ status: 'ingested', ingestedYears: 3, estimateRows: 0 });
    expect(createAnalystEstimateHandler.main).not.toHaveBeenCalled();
  });

  it('a TARGET source failure between reads persists NOTHING — all reads complete before any write (G1)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    estimatesProvider.getEstimates.mockRejectedValue(new SourceDownError('fmp'));

    await expect(service.ingestTicker({ ticker: 'AAPL' })).rejects.toBeInstanceOf(SourceDownError);

    expect(createAnnualFinancialHandler.main).not.toHaveBeenCalled();
    expect(updateAnnualFinancialByIdHandler.main).not.toHaveBeenCalled();
    expect(createIngestionQuarantineHandler.main).not.toHaveBeenCalled();
    expect(createAnalystEstimateHandler.main).not.toHaveBeenCalled();
  });

  it('a PEER failing at getEstimates degrades with ZERO writes for that peer (G1)', async () => {
    estimatesProvider.getEstimates.mockImplementation((assetId) =>
      assetId.ticker === 'MSFT'
        ? Promise.reject(new SourceDownError('fmp'))
        : Promise.resolve(buildVintages(assetId.ticker, [2024, 2025])),
    );

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    const degradedPeer = summary.peers.find((peer) => peer.ticker === 'MSFT');
    expect(degradedPeer?.status).toBe('degraded');
    // Financial writes: target (3) + GOOGL (3) — none for MSFT.
    expect(createAnnualFinancialHandler.main).toHaveBeenCalledTimes(6);
    const writtenCompanyIds = createAnnualFinancialHandler.main.mock.calls.map(
      ([payload]) => payload.companyId,
    );
    expect(writtenCompanyIds).not.toContain('company-MSFT');
  });

  it('manual peerOverrides are honored even when the target is cached (G3)', async () => {
    getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
      if (queryStatement?.where?.companyId?.eq === 'company-AAPL') {
        return Promise.resolve([
          { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(2) },
        ]);
      }
      return Promise.resolve([]);
    });
    peersProvider.getPeers.mockResolvedValue([]);

    const summary = await service.ingestTicker({
      ticker: 'AAPL',
      peerOverrides: { add: ['SONY'] },
    });

    expect(summary.target.status).toBe('cached');
    const sony = summary.peers.find((peer) => peer.ticker === 'SONY');
    expect(sony?.status).toBe('ingested');
    expect(createPeerGroupHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ peerCompanyId: 'company-SONY', source: 'MANUAL' }),
      undefined,
    );
  });

  it('force bypasses the 7-day cache and refetches', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(2) },
    ]);

    const summary = await service.ingestTicker({ ticker: 'AAPL', force: true });

    expect(fundamentalsProvider.getAnnualFinancials).toHaveBeenCalled();
    expect(summary.target.status).toBe('ingested');
  });

  it('refetches when the latest ingestedAt is older than 7 days', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(9) },
    ]);

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(fundamentalsProvider.getAnnualFinancials).toHaveBeenCalled();
    expect(summary.target.status).toBe('ingested');
  });

  it('refetches at the EXACT 7-day boundary — freshness is strictly under 7 days (F8d)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-1', companyId: 'company-AAPL', fiscalYear: 2023, ingestedAt: isoDaysAgo(7) },
    ]);

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(fundamentalsProvider.getAnnualFinancials).toHaveBeenCalled();
    expect(summary.target.status).toBe('ingested');
  });

  it('upserts idempotently on (companyId, fiscalYear): existing rows update by id, new rows create', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-2021', companyId: 'company-AAPL', fiscalYear: 2021, ingestedAt: isoDaysAgo(30) },
    ]);

    await service.ingestTicker({ ticker: 'AAPL' });

    expect(updateAnnualFinancialByIdHandler.main).toHaveBeenCalledTimes(1);
    expect(updateAnnualFinancialByIdHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'af-2021', fiscalYear: 2021 }),
      undefined,
      undefined,
    );
    expect(createAnnualFinancialHandler.main).toHaveBeenCalledTimes(2); // 2022, 2023
  });

  it('estimate vintages are ALWAYS inserted, never updated (ADR-004), even when re-ingesting', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    getAnnualFinancialsHandler.main.mockResolvedValue([
      { id: 'af-2021', companyId: 'company-AAPL', fiscalYear: 2021, ingestedAt: isoDaysAgo(30) },
    ]);

    await service.ingestTicker({ ticker: 'AAPL', force: true });

    expect(createAnalystEstimateHandler.main).toHaveBeenCalledTimes(2);
    const vintagePayload = createAnalystEstimateHandler.main.mock.calls[0][0];
    expect(vintagePayload).toMatchObject({
      id: expect.any(String),
      companyId: 'company-AAPL',
      targetFiscalYear: 2024,
      estimateDate: expect.any(String),
      source: 'fmp',
    });
  });

  it('quarantines a violating row (full payload + rule) and persists only the clean rows (G3)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    const corrupt = buildFinancials('AAPL', [2021, 2022, 2023]);
    corrupt[1] = { ...corrupt[1], revenue: undefined };
    fundamentalsProvider.getAnnualFinancials.mockResolvedValue(corrupt);

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(createIngestionQuarantineHandler.main).toHaveBeenCalledTimes(1);
    expect(createIngestionQuarantineHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'fmp',
        ruleViolated: QUARANTINE_RULE.MISSING_CRITICAL_FIELD,
        payload: expect.objectContaining({ fiscalYear: 2022 }),
        isResolved: false,
      }),
      undefined,
    );
    // Only the 2 clean years persist.
    expect(createAnnualFinancialHandler.main).toHaveBeenCalledTimes(2);
    // G4a: an exclusionary violation counts in BOTH — one excluded row, one quarantine entry.
    expect(summary.target.quarantinedRows).toBe(1);
    expect(summary.target.quarantineEntries).toBe(1);
    expect(summary.totals.quarantined).toBe(1);
  });

  it('a fiscal-year gap is recorded as ONE informational quarantine entry while ALL present rows persist (F5)', async () => {
    peersProvider.getPeers.mockResolvedValue([]);
    fundamentalsProvider.getAnnualFinancials.mockResolvedValue(
      buildFinancials('AAPL', [2018, 2020, 2021]),
    );

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    expect(createIngestionQuarantineHandler.main).toHaveBeenCalledTimes(1);
    expect(createIngestionQuarantineHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'fmp',
        ruleViolated: QUARANTINE_RULE.NON_CONTIGUOUS_SERIES,
        payload: expect.objectContaining({ gaps: [{ from: 2018, to: 2020 }] }),
        isResolved: false,
      }),
      undefined,
    );
    // The valid year AFTER the gap is NOT excluded — all 3 rows persist.
    expect(createAnnualFinancialHandler.main).toHaveBeenCalledTimes(3);
    expect(summary.target.ingestedYears).toBe(3);
    // G4a: the informational gap notice is an ENTRY but excludes no row — the counts differ.
    expect(summary.target.quarantinedRows).toBe(0);
    expect(summary.target.quarantineEntries).toBe(1);
    expect(summary.totals.quarantined).toBe(0);
  });

  it('a persistently failing peer degrades and the run continues (FR-18)', async () => {
    identityResolver.resolveCompany.mockImplementation((assetId) => {
      if (assetId.ticker === 'MSFT') {
        return Promise.reject(new SourceDownError('fmp'));
      }
      return Promise.resolve(companyFor(assetId.ticker));
    });

    const summary = await service.ingestTicker({ ticker: 'AAPL' });

    const degradedPeer = summary.peers.find((peer) => peer.ticker === 'MSFT');
    expect(degradedPeer).toMatchObject({
      status: 'degraded',
      degradedReason: expect.stringContaining('SourceDownError'),
    });
    const healthyPeer = summary.peers.find((peer) => peer.ticker === 'GOOGL');
    expect(healthyPeer?.status).toBe('ingested');
    expect(summary.totals.degraded).toBe(1);
    // No peer link is persisted for the degraded peer.
    expect(createPeerGroupHandler.main).toHaveBeenCalledTimes(1);
  });

  it('a failing TARGET propagates — the run has no result to degrade into', async () => {
    identityResolver.resolveCompany.mockRejectedValue(new SourceDownError('fmp'));

    await expect(service.ingestTicker({ ticker: 'AAPL' })).rejects.toBeInstanceOf(SourceDownError);
  });

  it('peerOverrides.add ingests extra peers with MANUAL source; peerOverrides.remove excludes source peers', async () => {
    const summary = await service.ingestTicker({
      ticker: 'AAPL',
      peerOverrides: { add: ['SONY'], remove: ['GOOGL'] },
    });

    const peerTickers = summary.peers.map((peer) => peer.ticker).sort();
    expect(peerTickers).toEqual(['MSFT', 'SONY']);

    expect(createPeerGroupHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ peerCompanyId: 'company-SONY', source: 'MANUAL' }),
      undefined,
    );
    expect(createPeerGroupHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ peerCompanyId: 'company-MSFT', source: 'FMP_STOCK_PEERS' }),
      undefined,
    );
  });

  it('does not duplicate an existing active peer link', async () => {
    peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }]);
    getPeerGroupsHandler.main.mockResolvedValue([
      { id: 'pg-1', companyId: 'company-AAPL', peerCompanyId: 'company-MSFT' },
    ]);

    await service.ingestTicker({ ticker: 'AAPL' });

    expect(createPeerGroupHandler.main).not.toHaveBeenCalled();
  });

  describe('group-level FX resolution (design D8, Option B)', () => {
    it('resolves FX once per distinct (currency, fiscalPeriodEnd) pair — two EUR peers on the same date dedupe to ONE call (4.1)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) => {
        const currency = assetId.ticker === 'AAPL' ? 'USD' : 'EUR';
        return Promise.resolve(companyFor(assetId.ticker, currency));
      });
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([
            { companyId: 'company-AAPL', fiscalPeriodEnd: '2023-09-30' }, // USD — skipped, no conversion needed
            { companyId: 'company-MSFT', fiscalPeriodEnd: '2023-09-30' }, // EUR
            { companyId: 'company-GOOGL', fiscalPeriodEnd: '2023-09-30' }, // EUR, SAME date as MSFT
          ]);
        }
        return Promise.resolve([]); // per-company freshness check
      });
      fxRateProvider.getFxRate.mockResolvedValue({
        baseCurrency: 'EUR',
        quoteCurrency: 'USD',
        rateDate: '2023-09-30',
        rate: 1.08,
        source: 'fred',
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      expect(fxRateProvider.getFxRate).toHaveBeenCalledTimes(1);
      expect(fxRateProvider.getFxRate).toHaveBeenCalledWith('EUR', 'USD', '2023-09-30');
      expect(createFxRatesHandler.main).toHaveBeenCalledTimes(1);
      expect(createFxRatesHandler.main).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            id: expect.any(String),
            baseCurrency: 'EUR',
            quoteCurrency: 'USD',
            rateDate: '2023-09-30',
            rate: 1.08,
            source: 'fred',
            ingestedAt: expect.any(String),
          }),
        ],
        undefined,
      );
      expect(summary.fx).toEqual({ resolvedPairs: 1, skippedExistingPairs: 0, degraded: [] });
    });

    it('does not duplicate an fx-rate row that already exists — forced re-ingest is idempotent (D6)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, assetId.ticker === 'AAPL' ? 'USD' : 'EUR')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([{ companyId: 'company-MSFT', fiscalPeriodEnd: '2023-09-30' }]);
        }
        return Promise.resolve([]);
      });
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2023-09-30', rate: '1.08' },
      ]);

      const summary = await service.ingestTicker({ ticker: 'AAPL', force: true });

      expect(fxRateProvider.getFxRate).not.toHaveBeenCalled();
      expect(createFxRatesHandler.main).not.toHaveBeenCalled();
      expect(summary.fx).toEqual({ resolvedPairs: 0, skippedExistingPairs: 1, degraded: [] });
    });

    it('re-ingest across a weekend fiscal close is idempotent — dedup keys off the RESOLVED rateDate, not fiscalPeriodEnd (D6 regression)', async () => {
      // 2023-12-31 is a Sunday: FRED has no observation for it, so the source resolves the most
      // recent business day, Friday 2023-12-29 (design D3). The persisted fx-rate row is keyed on
      // that resolved rateDate, NOT on the fiscalPeriodEnd that triggered the lookup — a naive
      // skip-check keyed on fiscalPeriodEnd would miss the existing row and re-insert a duplicate.
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, assetId.ticker === 'AAPL' ? 'USD' : 'EUR')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([{ companyId: 'company-MSFT', fiscalPeriodEnd: '2023-12-31' }]);
        }
        return Promise.resolve([]);
      });
      getFxRatesHandler.main.mockResolvedValue([
        { baseCurrency: 'EUR', quoteCurrency: 'USD', rateDate: '2023-12-29', rate: '1.08' },
      ]);
      fxRateProvider.getFxRate.mockResolvedValue({
        baseCurrency: 'EUR',
        quoteCurrency: 'USD',
        rateDate: '2023-12-29',
        rate: 1.08,
        source: 'fred',
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL', force: true });

      // The fiscalPeriodEnd (2023-12-31) does not pre-match the stored key (2023-12-29), so the
      // source IS consulted to resolve it — but the resolved rateDate already exists, so the
      // step must skip the insert instead of duplicating it.
      expect(fxRateProvider.getFxRate).toHaveBeenCalledTimes(1);
      expect(createFxRatesHandler.main).not.toHaveBeenCalled();
      expect(summary.fx).toEqual({ resolvedPairs: 0, skippedExistingPairs: 1, degraded: [] });
    });

    it('two distinct weekend fiscal closes resolving to the SAME business day insert only ONE fx-rate row (intra-batch dedup)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) => {
        const currency = assetId.ticker === 'AAPL' ? 'USD' : 'EUR';
        return Promise.resolve(companyFor(assetId.ticker, currency));
      });
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([
            { companyId: 'company-AAPL', fiscalPeriodEnd: '2023-09-30' }, // USD — no conversion needed
            { companyId: 'company-MSFT', fiscalPeriodEnd: '2023-12-31' }, // EUR, Sunday
            { companyId: 'company-GOOGL', fiscalPeriodEnd: '2023-12-30' }, // EUR, Saturday — distinct pair, same resolved day
          ]);
        }
        return Promise.resolve([]);
      });
      fxRateProvider.getFxRate.mockResolvedValue({
        baseCurrency: 'EUR',
        quoteCurrency: 'USD',
        rateDate: '2023-12-29', // both weekend closes resolve to the same Friday
        rate: 1.08,
        source: 'fred',
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      // distinctFxPairs treats (EUR, 2023-12-31) and (EUR, 2023-12-30) as two distinct pairs, so
      // the source is consulted twice — but both resolve to the same business day, so only ONE
      // row may be persisted.
      expect(fxRateProvider.getFxRate).toHaveBeenCalledTimes(2);
      expect(createFxRatesHandler.main).toHaveBeenCalledTimes(1);
      expect(createFxRatesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ baseCurrency: 'EUR', rateDate: '2023-12-29', rate: 1.08 })],
        undefined,
      );
      expect(summary.fx).toEqual({ resolvedPairs: 1, skippedExistingPairs: 1, degraded: [] });
    });

    it('a currency without FX coverage degrades honestly — no fabricated rate, the run still completes (D5/FR-18)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, assetId.ticker === 'AAPL' ? 'USD' : 'TWD')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'TSM' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([{ companyId: 'company-TSM', fiscalPeriodEnd: '2023-09-30' }]);
        }
        return Promise.resolve([]);
      });
      fxRateProvider.getFxRate.mockRejectedValue(new SourceNotFoundError('fred', 'TWD/USD'));

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      expect(createFxRatesHandler.main).not.toHaveBeenCalled();
      expect(summary.fx.resolvedPairs).toBe(0);
      expect(summary.fx.degraded).toEqual([
        expect.objectContaining({
          baseCurrency: 'TWD',
          rateDate: '2023-09-30',
          reason: expect.stringContaining('SourceNotFoundError'),
        }),
      ]);
    });

    it('keys off the annual-financial row reportedCurrency, NOT company.reportingCurrency — an ADR peer (company=USD) whose statements are in JPY resolves the JPY pair (D10, 7B.5)', async () => {
      // SONY is an ADR: FMP profile.currency (→ company.reportingCurrency) is USD (the NYSE quote
      // currency), but its statements are reported in JPY. The step must fetch JPY→USD.
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, 'USD')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'SONY' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([
            { companyId: 'company-AAPL', fiscalPeriodEnd: '2023-09-30', reportedCurrency: 'USD' },
            { companyId: 'company-SONY', fiscalPeriodEnd: '2023-09-30', reportedCurrency: 'JPY' },
          ]);
        }
        return Promise.resolve([]);
      });
      fxRateProvider.getFxRate.mockResolvedValue({
        baseCurrency: 'JPY',
        quoteCurrency: 'USD',
        rateDate: '2023-09-30',
        rate: 0.0067,
        source: 'fred',
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      expect(fxRateProvider.getFxRate).toHaveBeenCalledTimes(1);
      expect(fxRateProvider.getFxRate).toHaveBeenCalledWith('JPY', 'USD', '2023-09-30');
      expect(createFxRatesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ baseCurrency: 'JPY', quoteCurrency: 'USD', rate: 0.0067 })],
        undefined,
      );
      expect(summary.fx.resolvedPairs).toBe(1);
    });

    it('a USD-only row set (reportedCurrency=USD) resolves 0 pairs — no self-conversion (7B.5)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, 'USD')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([
            { companyId: 'company-AAPL', fiscalPeriodEnd: '2023-09-30', reportedCurrency: 'USD' },
            { companyId: 'company-MSFT', fiscalPeriodEnd: '2023-09-30', reportedCurrency: 'USD' },
          ]);
        }
        return Promise.resolve([]);
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      expect(fxRateProvider.getFxRate).not.toHaveBeenCalled();
      expect(createFxRatesHandler.main).not.toHaveBeenCalled();
      expect(summary.fx.resolvedPairs).toBe(0);
    });

    it('falls back to company.reportingCurrency for a row with no reportedCurrency (older backfills, 7B.5)', async () => {
      identityResolver.resolveCompany.mockImplementation((assetId) =>
        Promise.resolve(companyFor(assetId.ticker, assetId.ticker === 'AAPL' ? 'USD' : 'EUR')),
      );
      peersProvider.getPeers.mockResolvedValue([{ ticker: 'MSFT' }]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          // No reportedCurrency on the row → fall back to company.reportingCurrency (EUR).
          return Promise.resolve([{ companyId: 'company-MSFT', fiscalPeriodEnd: '2023-09-30' }]);
        }
        return Promise.resolve([]);
      });
      fxRateProvider.getFxRate.mockResolvedValue({
        baseCurrency: 'EUR',
        quoteCurrency: 'USD',
        rateDate: '2023-09-30',
        rate: 1.08,
        source: 'fred',
      });

      const summary = await service.ingestTicker({ ticker: 'AAPL' });

      expect(fxRateProvider.getFxRate).toHaveBeenCalledWith('EUR', 'USD', '2023-09-30');
      expect(summary.fx.resolvedPairs).toBe(1);
    });

    it('reads COMPARISON_CURRENCY from config (default USD) and never resolves a same-currency pair', async () => {
      peersProvider.getPeers.mockResolvedValue([]);
      getAnnualFinancialsHandler.main.mockImplementation((queryStatement) => {
        if (queryStatement?.where?.companyId?.in) {
          return Promise.resolve([{ companyId: 'company-AAPL', fiscalPeriodEnd: '2023-09-30' }]);
        }
        return Promise.resolve([]);
      });

      await service.ingestTicker({ ticker: 'AAPL' });

      expect(configService.get).toHaveBeenCalledWith('COMPARISON_CURRENCY', 'USD');
      expect(fxRateProvider.getFxRate).not.toHaveBeenCalled();
      expect(createFxRatesHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('ingestHistoricalPriceSeries — directed backfill (design D1/D8, add-gap-finder-historical-price)', () => {
    const COMPANY_ID = 'company-AAPL';
    const TICKER = 'AAPL';

    it('resolves the series via getPriceSeries and persists idempotent by (companyId, priceDate) (4.1)', async () => {
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-28', close: 170.43, marketCap: 2_653_450_000_000, source: 'fmp' },
        { priceDate: '2023-09-29', close: 171.21, marketCap: 2_665_557_531_000, source: 'fmp' },
      ]);

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-28',
        '2023-09-29',
      );

      expect(historicalPriceProvider.getPriceSeries).toHaveBeenCalledWith(
        TICKER,
        '2023-09-28',
        '2023-09-29',
      );
      expect(createHistoricalPricesHandler.main).toHaveBeenCalledTimes(1);
      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            id: expect.any(String),
            companyId: COMPANY_ID,
            priceDate: '2023-09-28',
            close: 170.43,
            marketCap: 2_653_450_000_000,
            source: 'fmp',
            ingestedAt: expect.any(String),
          }),
          expect.objectContaining({
            id: expect.any(String),
            companyId: COMPANY_ID,
            priceDate: '2023-09-29',
            close: 171.21,
          }),
        ],
        undefined,
      );
      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 2,
        skippedExistingRows: 0,
        degradedRows: 0,
      });
    });

    it('re-ingesting an overlapping window does NOT duplicate rows — dedup by the RESOLVED priceDate against what is already persisted (D8 lesson)', async () => {
      getHistoricalPricesHandler.main.mockResolvedValue([
        { companyId: COMPANY_ID, priceDate: '2023-09-28T00:00:00.000Z', close: '170.4300' },
      ]);
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-28', close: 170.43, source: 'fmp' }, // already persisted — must skip
        { priceDate: '2023-09-29', close: 171.21, source: 'fmp' }, // new — must persist
      ]);

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-25',
        '2023-09-29',
      );

      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-29', close: 171.21 })],
        undefined,
      );
      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 1,
        skippedExistingRows: 1,
        degradedRows: 0,
      });
    });

    it('dedupes an intra-batch repeat — two rows the source returns for the SAME resolved priceDate persist only ONE', async () => {
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-29', close: 171.21, source: 'fmp' },
        { priceDate: '2023-09-29', close: 171.21, source: 'fmp' }, // duplicate resolved date
      ]);

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-29',
        '2023-09-29',
      );

      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-29' })],
        undefined,
      );
      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 1,
        skippedExistingRows: 1,
        degradedRows: 0,
      });
    });

    it('a ticker with no coverage degrades honestly — typed error annotated, ZERO rows fabricated (D5/FR-18)', async () => {
      historicalPriceProvider.getPriceSeries.mockRejectedValue(
        new SourceNotFoundError('fmp', TICKER),
      );

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-25',
        '2023-09-29',
      );

      expect(createHistoricalPricesHandler.main).not.toHaveBeenCalled();
      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 0,
        skippedExistingRows: 0,
        degradedRows: 0,
        degradedReason: expect.stringContaining('SourceNotFoundError'),
      });
    });

    it('rounds a close price with more than 4 decimals before persisting instead of letting the raw float escape (FieldSchema decimal(12,4))', async () => {
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-28', close: 100 / 3, source: 'fmp' }, // 33.333333333333336
      ]);

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-28',
        '2023-09-28',
      );

      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-28', close: 33.3333 })],
        undefined,
      );
      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 1,
        skippedExistingRows: 0,
        degradedRows: 0,
      });
    });

    it('rounds a marketCap with more than 2 decimals before persisting; a null/undefined marketCap passes through untouched', async () => {
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-27', close: 169.5, marketCap: 2_653_450_000_000.006, source: 'fmp' },
        { priceDate: '2023-09-28', close: 170.43, marketCap: undefined, source: 'fmp' },
      ]);

      await service.ingestHistoricalPriceSeries(COMPANY_ID, TICKER, '2023-09-27', '2023-09-28');

      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [
          expect.objectContaining({ priceDate: '2023-09-27', marketCap: 2_653_450_000_000.01 }),
          expect.objectContaining({ priceDate: '2023-09-28', marketCap: undefined }),
        ],
        undefined,
      );
    });

    it('a row whose persist rejects is skipped+counted while the rest of the series still persists (per-row fallback after a rejected batch, honest-degrade)', async () => {
      historicalPriceProvider.getPriceSeries.mockResolvedValue([
        { priceDate: '2023-09-27', close: 169.5, source: 'fmp' },
        { priceDate: '2023-09-28', close: 170.43, source: 'fmp' }, // this one fails to persist
        { priceDate: '2023-09-29', close: 171.21, source: 'fmp' },
      ]);
      createHistoricalPricesHandler.main.mockImplementation(
        (payload: Array<{ priceDate: string }>) => {
          if (payload.length > 1) {
            // The batched insert is rejected wholesale — forces the per-row fallback.
            return Promise.reject(new Error('batch insert violates numeric field overflow'));
          }
          if (payload[0].priceDate === '2023-09-28') {
            return Promise.reject(new Error('numeric field overflow'));
          }
          return Promise.resolve(true);
        },
      );

      const result = await service.ingestHistoricalPriceSeries(
        COMPANY_ID,
        TICKER,
        '2023-09-27',
        '2023-09-29',
      );

      expect(result).toEqual({
        ticker: TICKER,
        resolvedRows: 2,
        skippedExistingRows: 0,
        degradedRows: 1,
      });
      // Both healthy rows persisted individually after the batch fallback.
      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-27' })],
        undefined,
      );
      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-29' })],
        undefined,
      );
      // The failing row was tried once on its own and never re-attempted.
      expect(createHistoricalPricesHandler.main).toHaveBeenCalledWith(
        [expect.objectContaining({ priceDate: '2023-09-28' })],
        undefined,
      );
    });
  });
});
