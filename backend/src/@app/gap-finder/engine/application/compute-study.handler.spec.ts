import {
  GapFinderCreateMarketShareHandler,
  GapFinderGetMarketSharesHandler,
} from '@app/gap-finder/market-share';
import { GapFinderCreateStudyHandler } from '@app/gap-finder/study';
import {
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as computeEngineResultModule from '../domain/compute-engine-result';
import { EngineInput, EngineResult } from '../domain/models';
import { ComputeStudyHandler } from './compute-study.handler';
import { EngineInputAssembler } from './engine-input.assembler';
import {
  CompanyNotIngestedError,
  MarketSnapshotUnavailableError,
  MissingMarketSnapshotError,
} from './engine.errors';

jest.mock('../domain/compute-engine-result');

const COMPANY_ID = 'company-aapl';

const ENGINE_INPUT: EngineInput = {
  target: {
    ticker: 'AAPL',
    marketSnapshot: { price: 220, marketCap: 3_000_000, netDebt: 50_000 },
    annualFinancials: [
      { fiscalYear: 2018, revenue: 100, ebitda: 20, netDebt: 40_000 },
      { fiscalYear: 2019, revenue: 110, ebitda: 22, netDebt: 50_000 },
    ],
    estimateVintages: [{ targetFiscalYear: 2020, estimateDate: '2019-06-01', epsEstimate: 6 }],
  },
  peers: [
    {
      ticker: 'MSFT',
      marketSnapshot: { price: 100, marketCap: 1_000_000 },
      annualFinancials: [],
      estimateVintages: [],
    },
  ],
  peerGroupHash: 'hash-msft',
  previousStudy: null,
};

/** Hand-built EngineResult fixture — a rated (non-NOT_RATED) verdict for the happy paths. */
function buildRatedResult(overrides: Partial<EngineResult> = {}): EngineResult {
  return {
    engineVersion: '1.0.0',
    compositeScore: -0.18,
    verdict: 'UNDERVALUED',
    notRated: false,
    gapBreakdown: {
      multiples: [
        {
          multiple: 'evEbitda',
          companyValue: 12.5,
          peerMedianValue: 15,
          validPeerCount: 3,
          rawGap: -0.1667,
          growthAdjustedGap: -0.15,
          nominalWeight: 0.35,
          effectiveWeight: 0.35,
          computable: true,
        },
        {
          multiple: 'peFwd',
          companyValue: 18,
          peerMedianValue: 20,
          validPeerCount: 3,
          rawGap: -0.1,
          growthAdjustedGap: -0.1,
          nominalWeight: 0.3,
          effectiveWeight: 0.3,
          computable: true,
        },
        {
          multiple: 'pFcf',
          companyValue: null,
          peerMedianValue: null,
          validPeerCount: 0,
          rawGap: null,
          growthAdjustedGap: null,
          nominalWeight: 0.25,
          effectiveWeight: 0,
          computable: false,
          exclusionReason: 'negative FCF',
        },
        {
          multiple: 'evSales',
          companyValue: 5,
          peerMedianValue: 4,
          validPeerCount: 3,
          rawGap: 0.25,
          growthAdjustedGap: 0.25,
          nominalWeight: 0.1,
          effectiveWeight: 0.35,
          computable: true,
        },
      ],
      excludedMultiples: [{ multiple: 'pFcf', reason: 'negative FCF' }],
      debtPenalty: 0,
      peerGroupWeak: false,
    },
    fairValueRange: { bear: 210, base: 230, bull: 250, bullGated: false },
    inverseDcf: null,
    marketShare: [
      { fiscalYear: 2018, revenueSharePct: 33.3333, peersIncluded: ['MSFT'] },
      { fiscalYear: 2019, revenueSharePct: 34.375, peersIncluded: ['MSFT'] },
    ],
    relativeDebt: [
      {
        fiscalYear: 2018,
        companyNetDebtToEbitda: 2,
        peerMedianNetDebtToEbitda: 1.8,
        validPeerCount: 3,
      },
      {
        fiscalYear: 2019,
        companyNetDebtToEbitda: 2.27,
        peerMedianNetDebtToEbitda: 1.9,
        validPeerCount: 3,
      },
    ],
    trackRecord: { insufficientData: true, evaluatedVintages: [], bias: null, suggestedHaircut: 0 },
    delta: { hasPrevious: false, reason: 'first study', attribution: null, comparable: false },
    ...overrides,
  };
}

describe('ComputeStudyHandler', () => {
  let handler: ComputeStudyHandler;

  const assembler = { assemble: jest.fn() };
  const createStudyHandler = { main: jest.fn() };
  const getMarketSharesHandler = { main: jest.fn() };
  const createMarketShareHandler = { main: jest.fn() };
  const computeEngineResult = computeEngineResultModule.computeEngineResult as jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ComputeStudyHandler,
        { provide: EngineInputAssembler, useValue: assembler },
        { provide: GapFinderCreateStudyHandler, useValue: createStudyHandler },
        { provide: GapFinderGetMarketSharesHandler, useValue: getMarketSharesHandler },
        { provide: GapFinderCreateMarketShareHandler, useValue: createMarketShareHandler },
      ],
    }).compile();

    handler = moduleRef.get(ComputeStudyHandler);

    assembler.assemble.mockResolvedValue({
      engineInput: ENGINE_INPUT,
      companyId: COMPANY_ID,
      previousStudyId: null,
      degradation: { nullFilingDateExcludedCount: 0, peersWithoutSnapshot: [] },
    });
    computeEngineResult.mockReturnValue(buildRatedResult());
    getMarketSharesHandler.main.mockResolvedValue([]);
    createStudyHandler.main.mockResolvedValue({ id: 'new-study-id' });
    createMarketShareHandler.main.mockResolvedValue({ id: 'new-market-share-id' });
  });

  describe('payload validation', () => {
    it('rejects a null body without throwing an unhandled TypeError', async () => {
      await expect(handler.main(null as never)).rejects.toThrow(BadRequestException);
    });

    it('rejects an undefined body', async () => {
      await expect(handler.main(undefined as never)).rejects.toThrow(BadRequestException);
    });

    it('rejects a missing/empty ticker', async () => {
      await expect(handler.main({ ticker: '' })).rejects.toThrow(BadRequestException);
    });

    it('no longer rejects asOfDate without marketSnapshot at the transport boundary — the assembler decides (add-gap-finder-historical-price, D5)', async () => {
      await handler.main({ ticker: 'AAPL', asOfDate: '2019-03-31' });

      expect(assembler.assemble).toHaveBeenCalledWith({
        ticker: 'AAPL',
        asOfDate: '2019-03-31',
        marketSnapshot: undefined,
      });
    });
  });

  describe('live compute (no asOfDate)', () => {
    it('persists a NEW study via the create handler with the mapped fields', async () => {
      await handler.main({ ticker: 'AAPL' });

      expect(createStudyHandler.main).toHaveBeenCalledTimes(1);
      const [payload] = createStudyHandler.main.mock.calls[0];

      expect(payload).toMatchObject({
        companyId: COMPANY_ID,
        price: 220,
        marketCap: 3_000_000,
        compositeScore: -0.18,
        verdict: 'UNDERVALUED',
        evEbitda: 12.5,
        peFwd: 18,
        evSales: 5,
        peerMedianPeFwd: 20,
        peerMedianEvEbitda: 15,
        fairValueLow: 210,
        fairValueBase: 230,
        fairValueHigh: 250,
        sectorAvgPe: null,
        marketAvgPe: null,
      });
      expect(typeof payload.id).toBe('string');
      expect(payload.id.length).toBeGreaterThan(0);
      expect(payload.fullReport.peers.hash).toBe('hash-msft');
      expect(payload.fullReport.appendix.engine_version).toBe('1.0.0');
      // FR-18: absolute references honestly absent (no source in Fase 3) — flagged, not silent.
      expect(payload.fullReport.absolute_context.warning).toEqual(expect.any(String));
    });

    it('rounds computed decimals to the schema scale (real float-division artifacts)', async () => {
      // 100/3 = 33.333333333333336 and 200/3 = 66.66666666666667 in JS — real artifacts a live
      // AAPL compute produces. FieldSchema's `decimals: [10, 4]` rejects the raw float with
      // "exceeds precision" (too many total digits) before it ever reaches "wrong magnitude".
      const base = buildRatedResult();
      computeEngineResult.mockReturnValue({
        ...base,
        gapBreakdown: {
          ...base.gapBreakdown,
          multiples: base.gapBreakdown.multiples.map((detail) =>
            detail.multiple === 'evEbitda'
              ? { ...detail, companyValue: 100 / 3, peerMedianValue: 200 / 3 }
              : detail,
          ),
        },
        marketShare: [{ fiscalYear: 2019, revenueSharePct: 100 / 3, peersIncluded: ['MSFT'] }],
      });

      await handler.main({ ticker: 'AAPL' });

      const [studyPayload] = createStudyHandler.main.mock.calls[0];
      expect(studyPayload.evEbitda).toBe(33.3333);
      expect(studyPayload.peerMedianEvEbitda).toBe(66.6667);

      const [marketSharePayload] = createMarketShareHandler.main.mock.calls[0];
      expect(marketSharePayload.revenueSharePct).toBe(33.3333);
    });

    it('persists the market_share rows for the years with data', async () => {
      await handler.main({ ticker: 'AAPL' });

      expect(createMarketShareHandler.main).toHaveBeenCalledTimes(2);
      const [firstPayload] = createMarketShareHandler.main.mock.calls[0];
      expect(firstPayload).toMatchObject({
        companyId: COMPANY_ID,
        peerGroupHash: 'hash-msft',
        fiscalYear: 2018,
        revenueSharePct: 33.3333,
      });
    });

    it('is idempotent: skips creating a market_share row that already exists for the hash+year', async () => {
      getMarketSharesHandler.main
        .mockResolvedValueOnce([{ id: 'existing' }])
        .mockResolvedValueOnce([]);

      await handler.main({ ticker: 'AAPL' });

      expect(createMarketShareHandler.main).toHaveBeenCalledTimes(1);
    });

    // 7C: `engineVersion` (BR-GAPFINDER-010) is part of the market_share comparability key
    // alongside peerGroupHash. A stale-cache smoke finding showed that after bumping
    // ENGINE_VERSION, `persistMarketShare`'s find-or-create kept skipping because its lookup
    // never included the engine version — so a methodology change never wrote a fresh row.
    // These two tests drive a fake store keyed by ALL FOUR columns to catch that exact bug:
    // the lookup's `where` clause must carry `engineVersion`, not just count on the mock
    // resolving an empty/non-empty array by coincidence.
    it('creates a NEW row when (companyId, peerGroupHash, fiscalYear) matches an existing row but engineVersion differs (BR-GAPFINDER-010)', async () => {
      const marketShareStore = [
        {
          companyId: COMPANY_ID,
          peerGroupHash: 'hash-msft',
          fiscalYear: 2018,
          engineVersion: '1.0.0',
        },
      ];
      getMarketSharesHandler.main.mockImplementation(
        (query: { where: Record<string, { eq: unknown }> }) =>
          marketShareStore.filter((row) =>
            Object.entries(query.where).every(
              ([field, condition]) => (row as Record<string, unknown>)[field] === condition.eq,
            ),
          ),
      );
      computeEngineResult.mockReturnValue(
        buildRatedResult({
          engineVersion: '1.1.0',
          marketShare: [{ fiscalYear: 2018, revenueSharePct: 33.3333, peersIncluded: ['MSFT'] }],
        }),
      );

      await handler.main({ ticker: 'AAPL' });

      expect(getMarketSharesHandler.main).toHaveBeenCalledWith(
        {
          where: {
            companyId: { eq: COMPANY_ID },
            peerGroupHash: { eq: 'hash-msft' },
            fiscalYear: { eq: 2018 },
            engineVersion: { eq: '1.1.0' },
          },
        },
        undefined,
        undefined,
      );
      expect(createMarketShareHandler.main).toHaveBeenCalledTimes(1);
      const [payload] = createMarketShareHandler.main.mock.calls[0];
      expect(payload).toMatchObject({
        companyId: COMPANY_ID,
        peerGroupHash: 'hash-msft',
        fiscalYear: 2018,
        engineVersion: '1.1.0',
        revenueSharePct: 33.3333,
      });
    });

    it('stays idempotent when the SAME engineVersion also matches: skip, no duplicate row created', async () => {
      const marketShareStore = [
        {
          companyId: COMPANY_ID,
          peerGroupHash: 'hash-msft',
          fiscalYear: 2018,
          engineVersion: '1.0.0',
        },
      ];
      getMarketSharesHandler.main.mockImplementation(
        (query: { where: Record<string, { eq: unknown }> }) =>
          marketShareStore.filter((row) =>
            Object.entries(query.where).every(
              ([field, condition]) => (row as Record<string, unknown>)[field] === condition.eq,
            ),
          ),
      );
      computeEngineResult.mockReturnValue(
        buildRatedResult({
          engineVersion: '1.0.0',
          marketShare: [{ fiscalYear: 2018, revenueSharePct: 33.3333, peersIncluded: ['MSFT'] }],
        }),
      );

      await handler.main({ ticker: 'AAPL' });

      expect(getMarketSharesHandler.main).toHaveBeenCalledWith(
        {
          where: {
            companyId: { eq: COMPANY_ID },
            peerGroupHash: { eq: 'hash-msft' },
            fiscalYear: { eq: 2018 },
            engineVersion: { eq: '1.0.0' },
          },
        },
        undefined,
        undefined,
      );
      expect(createMarketShareHandler.main).not.toHaveBeenCalled();
    });

    it('returns the full traceable EngineResult plus persistence metadata', async () => {
      const response = await handler.main({ ticker: 'AAPL' });

      expect(response.persisted).toBe(true);
      expect(response.studyId).toBe('new-study-id');
      expect(response.companyId).toBe(COMPANY_ID);
      expect(response.result.compositeScore).toBe(-0.18);
      expect(response.result.gapBreakdown.multiples).toHaveLength(4);
    });

    it('surfaces the assembler degradation on the live-persisted response (FR-18)', async () => {
      assembler.assemble.mockResolvedValue({
        engineInput: ENGINE_INPUT,
        companyId: COMPANY_ID,
        previousStudyId: null,
        degradation: { nullFilingDateExcludedCount: 2, peersWithoutSnapshot: ['MSFT'] },
      });

      const response = await handler.main({ ticker: 'AAPL' });

      expect(response.degradation).toEqual({
        nullFilingDateExcludedCount: 2,
        peersWithoutSnapshot: ['MSFT'],
      });
    });

    it('populates fullReport.peers.rejected from the degraded peers (FR-18, no longer hardcoded [])', async () => {
      assembler.assemble.mockResolvedValue({
        engineInput: ENGINE_INPUT,
        companyId: COMPANY_ID,
        previousStudyId: null,
        degradation: { nullFilingDateExcludedCount: 0, peersWithoutSnapshot: ['MSFT'] },
      });

      await handler.main({ ticker: 'AAPL' });

      const [payload] = createStudyHandler.main.mock.calls[0];
      expect(payload.fullReport.peers.rejected).toEqual(['MSFT']);
      expect(payload.fullReport.appendix.degradation).toEqual({
        nullFilingDateExcludedCount: 0,
        peersWithoutSnapshot: ['MSFT'],
      });
    });

    it('maps NOT_RATED to 422 and persists nothing', async () => {
      computeEngineResult.mockReturnValue(
        buildRatedResult({ notRated: true, notRatedReason: 'fewer than 2 computable multiples' }),
      );

      await expect(handler.main({ ticker: 'MICROCAP' })).rejects.toThrow(
        UnprocessableEntityException,
      );

      expect(createStudyHandler.main).not.toHaveBeenCalled();
      expect(createMarketShareHandler.main).not.toHaveBeenCalled();
    });

    it('carries the peersWithoutSnapshot degradation context in the 422 body when NOT_RATED comes from an all-peers-degraded assembly', async () => {
      assembler.assemble.mockResolvedValue({
        engineInput: ENGINE_INPUT,
        companyId: COMPANY_ID,
        previousStudyId: null,
        degradation: { nullFilingDateExcludedCount: 1, peersWithoutSnapshot: ['MSFT'] },
      });
      computeEngineResult.mockReturnValue(
        buildRatedResult({ notRated: true, notRatedReason: 'fewer than 2 computable multiples' }),
      );

      let caught: UnprocessableEntityException | undefined;
      try {
        await handler.main({ ticker: 'MICROCAP' });
      } catch (error) {
        caught = error as UnprocessableEntityException;
      }

      expect(caught).toBeInstanceOf(UnprocessableEntityException);
      const body = caught!.getResponse() as {
        detail?: { degradation?: { peersWithoutSnapshot: string[] } };
      };
      expect(body.detail?.degradation?.peersWithoutSnapshot).toEqual(['MSFT']);
    });

    it('maps CompanyNotIngestedError to 404 pointing at ingestion', async () => {
      assembler.assemble.mockRejectedValue(new CompanyNotIngestedError('GHOST'));

      await expect(handler.main({ ticker: 'GHOST' })).rejects.toThrow(NotFoundException);

      expect(createStudyHandler.main).not.toHaveBeenCalled();
    });

    it('maps MissingMarketSnapshotError to 400 (asOfDate with no historical price and no override, add-gap-finder-historical-price D5)', async () => {
      assembler.assemble.mockRejectedValue(new MissingMarketSnapshotError('2019-03-31'));

      let caught: BadRequestException | undefined;
      try {
        await handler.main({ ticker: 'AAPL', asOfDate: '2019-03-31' });
      } catch (error) {
        caught = error as BadRequestException;
      }

      expect(caught).toBeInstanceOf(BadRequestException);
      const body = caught!.getResponse() as { translation?: string };
      expect(body.translation).toBe('gapFinder.error.engineMissingMarketSnapshot');
      expect(createStudyHandler.main).not.toHaveBeenCalled();
    });

    it('maps MarketSnapshotUnavailableError to 503 (live compute, no quote available from the provider)', async () => {
      assembler.assemble.mockRejectedValue(new MarketSnapshotUnavailableError('AAPL'));

      let caught: ServiceUnavailableException | undefined;
      try {
        await handler.main({ ticker: 'AAPL' });
      } catch (error) {
        caught = error as ServiceUnavailableException;
      }

      expect(caught).toBeInstanceOf(ServiceUnavailableException);
      const body = caught!.getResponse() as { translation?: string };
      expect(body.translation).toBe('gapFinder.error.engineMarketSnapshotUnavailable');
      expect(createStudyHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('asOfDate compute (counterfactual)', () => {
    it('returns the result WITHOUT persisting a study or market_share rows', async () => {
      const response = await handler.main({
        ticker: 'AAPL',
        asOfDate: '2019-03-31',
        marketSnapshot: { price: 50, marketCap: 800_000 },
      });

      expect(response.persisted).toBe(false);
      expect(response.studyId).toBeNull();
      expect(createStudyHandler.main).not.toHaveBeenCalled();
      expect(createMarketShareHandler.main).not.toHaveBeenCalled();
      expect(getMarketSharesHandler.main).not.toHaveBeenCalled();
    });

    it('surfaces the assembler degradation on the non-persisted asOf response too (FR-18)', async () => {
      assembler.assemble.mockResolvedValue({
        engineInput: ENGINE_INPUT,
        companyId: COMPANY_ID,
        previousStudyId: null,
        degradation: { nullFilingDateExcludedCount: 0, peersWithoutSnapshot: ['MSFT'] },
      });

      const response = await handler.main({
        ticker: 'AAPL',
        asOfDate: '2019-03-31',
        marketSnapshot: { price: 50, marketCap: 800_000 },
      });

      expect(response.degradation).toEqual({
        nullFilingDateExcludedCount: 0,
        peersWithoutSnapshot: ['MSFT'],
      });
    });
  });
});
