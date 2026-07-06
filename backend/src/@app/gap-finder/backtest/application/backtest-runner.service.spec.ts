import { GapFinderBacktestResultVerdictEnum, GapFinderBacktestRunStatusEnum } from '@api/graphql';
import { MissingMarketSnapshotError } from '@app/gap-finder/engine/application';
import * as computeEngineResultModule from '@app/gap-finder/engine/domain/compute-engine-result';
import { EngineInput, EngineResult } from '@app/gap-finder/engine/domain/models';
import { BadRequestException } from '@nestjs/common';
import { BacktestRunner } from './backtest-runner.service';

jest.mock('@app/gap-finder/engine/domain/compute-engine-result');

const ENGINE_INPUT: EngineInput = {
  target: {
    ticker: 'AAPL',
    marketSnapshot: { price: 100 },
    annualFinancials: [],
    estimateVintages: [],
  },
  peers: [],
  peerGroupHash: 'hash-aapl',
  previousStudy: null,
};

function buildEngineResult(overrides: Partial<EngineResult> = {}): EngineResult {
  return {
    engineVersion: '1.1.0',
    compositeScore: -0.15,
    verdict: 'UNDERVALUED',
    notRated: false,
    gapBreakdown: { multiples: [], excludedMultiples: [], debtPenalty: 0, peerGroupWeak: false },
    fairValueRange: null,
    inverseDcf: null,
    marketShare: [],
    relativeDebt: [],
    trackRecord: { insufficientData: true, evaluatedVintages: [], bias: null, suggestedHaircut: 0 },
    delta: { hasPrevious: false, reason: 'first study', attribution: null, comparable: false },
    ...overrides,
  };
}

describe('BacktestRunner (design D1-D3, D8 — walk-forward loop + run lifecycle)', () => {
  let runner: BacktestRunner;

  const assembler = { assemble: jest.fn() };
  const realizedReturnService = { resolveHorizons: jest.fn() };
  const createBacktestRunHandler = { main: jest.fn() };
  const updateBacktestRunByIdHandler = { main: jest.fn() };
  const createBacktestResultHandler = { main: jest.fn() };
  const computeEngineResult = computeEngineResultModule.computeEngineResult as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    runner = new BacktestRunner(
      assembler as never,
      realizedReturnService as never,
      createBacktestRunHandler as never,
      updateBacktestRunByIdHandler as never,
      createBacktestResultHandler as never,
    );

    assembler.assemble.mockResolvedValue({
      engineInput: ENGINE_INPUT,
      companyId: 'company-aapl',
      previousStudyId: null,
      degradation: {
        nullFilingDateExcludedCount: 0,
        peersWithoutSnapshot: [],
        pointsWithoutFxRate: [],
      },
    });
    computeEngineResult.mockReturnValue(buildEngineResult());
    realizedReturnService.resolveHorizons.mockResolvedValue({
      fwdReturn6M: 0.05,
      fwdReturn12M: 0.1,
      fwdReturn24M: 0.2,
    });
    createBacktestRunHandler.main.mockResolvedValue({ id: 'run-1' });
    updateBacktestRunByIdHandler.main.mockResolvedValue({ id: 'run-1' });
    createBacktestResultHandler.main.mockResolvedValue({ id: 'result-1' });
  });

  describe('walk-forward loop (5.1)', () => {
    it('calls assembler.assemble + computeEngineResult directly for each (asOf, ticker) — NOT ComputeStudyHandler', async () => {
      await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-06-30',
      });

      // Two quarters (2016-03-31, 2016-06-30) x 1 ticker = 2 computes.
      expect(assembler.assemble).toHaveBeenCalledTimes(2);
      expect(assembler.assemble).toHaveBeenNthCalledWith(1, {
        ticker: 'AAPL',
        asOfDate: '2016-03-31',
      });
      expect(assembler.assemble).toHaveBeenNthCalledWith(2, {
        ticker: 'AAPL',
        asOfDate: '2016-06-30',
      });
      expect(computeEngineResult).toHaveBeenCalledTimes(2);
      expect(computeEngineResult).toHaveBeenCalledWith(ENGINE_INPUT);
    });

    it('a notRated result is a SKIP: no backtest-result row is written and the run still reaches DONE', async () => {
      computeEngineResult.mockReturnValue(
        buildEngineResult({ notRated: true, notRatedReason: 'too few peers' }),
      );

      const response = await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      expect(createBacktestResultHandler.main).not.toHaveBeenCalled();
      expect(response.status).toBe('DONE');
    });

    it('a computable cut writes ONE COMPLETE backtest-result row in a single create (verdict + compositeScore + fwdReturn6M/12M/24M)', async () => {
      await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      expect(createBacktestResultHandler.main).toHaveBeenCalledTimes(1);
      const [payload] = createBacktestResultHandler.main.mock.calls[0];

      expect(payload).toMatchObject({
        backtestRunId: 'run-1',
        asOf: '2016-03-31',
        companyId: 'company-aapl',
        verdict: GapFinderBacktestResultVerdictEnum.UNDERVALUED,
        compositeScore: -0.15,
        fwdReturn6M: 0.05,
        fwdReturn12M: 0.1,
        fwdReturn24M: 0.2,
        sectorReturn12M: null,
        marketReturn12M: null,
      });
      expect(typeof payload.id).toBe('string');
    });

    it('a target unpriceable at asOf (MissingMarketSnapshotError — e.g. a company that IPO’d INSIDE the backtest window) is a SKIP: the cut is not written, the loop continues to the other cuts, and the run still reaches DONE', async () => {
      // Only the FIRST cut (2016-03-31) is unpriceable — e.g. the company has no historical price
      // on or before that asOf because it IPO'd later in the window. `mockRejectedValueOnce` queues
      // exactly one rejection; the remaining calls fall back to the default `mockResolvedValue` set
      // in `beforeEach`.
      assembler.assemble.mockRejectedValueOnce(new MissingMarketSnapshotError('2016-03-31'));

      const response = await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-09-30',
      });

      // Three quarters (2016-03-31, 2016-06-30, 2016-09-30) x 1 ticker = 3 cuts; the first throws,
      // the other two compute normally.
      expect(assembler.assemble).toHaveBeenCalledTimes(3);
      expect(createBacktestResultHandler.main).toHaveBeenCalledTimes(2);
      expect(response.status).toBe('DONE');
      expect(response.report?.coverage).toMatchObject({ total: 3, computed: 2, skipped: 1 });
    });
  });

  describe('run lifecycle (5.2)', () => {
    it('creates the run QUEUED with startedAt set, then transitions to RUNNING before computing', async () => {
      await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      const [createPayload] = createBacktestRunHandler.main.mock.calls[0];
      expect(createPayload.status).toBe(GapFinderBacktestRunStatusEnum.QUEUED);
      expect(typeof createPayload.startedAt).toBe('string');

      const [firstUpdatePayload] = updateBacktestRunByIdHandler.main.mock.calls[0];
      expect(firstUpdatePayload.id).toBe('run-1');
      expect(firstUpdatePayload.status).toBe(GapFinderBacktestRunStatusEnum.RUNNING);
    });

    it('advances currentStep across iterations', async () => {
      await runner.main({
        tickers: ['AAPL', 'MSFT'],
        universe: 'AAPL,MSFT',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      const currentSteps = updateBacktestRunByIdHandler.main.mock.calls
        .map(([payload]) => payload.currentStep)
        .filter((step): step is string => typeof step === 'string');

      // 1 quarter x 2 tickers = 2 cursor advances, each a distinct, informative value.
      expect(currentSteps.length).toBeGreaterThanOrEqual(2);
      expect(new Set(currentSteps).size).toBe(currentSteps.length);
    });

    it('on success, transitions to DONE with finishedAt and persists the report under params.report', async () => {
      const response = await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
        params: { note: 'smoke' },
      });

      const lastUpdateCall =
        updateBacktestRunByIdHandler.main.mock.calls[
          updateBacktestRunByIdHandler.main.mock.calls.length - 1
        ];
      const [finalPayload] = lastUpdateCall;

      expect(finalPayload.status).toBe(GapFinderBacktestRunStatusEnum.DONE);
      expect(typeof finalPayload.finishedAt).toBe('string');
      expect(finalPayload.params.note).toBe('smoke');
      expect(finalPayload.params.report).toBeDefined();
      expect(response.status).toBe('DONE');
      expect(response.report?.engineVersion).toBe('1.1.0');
    });

    it('scopes the report to the run engineVersion (FR-34) — a single run, single version', async () => {
      const response = await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      const [createPayload] = createBacktestRunHandler.main.mock.calls[0];
      expect(response.report?.engineVersion).toBe(createPayload.engineVersion);
    });

    it('on an infrastructure error, transitions to FAILED with the error populated and rethrows', async () => {
      createBacktestResultHandler.main.mockRejectedValue(new Error('db connection lost'));

      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: '2016-01-01',
          periodEnd: '2016-03-31',
        }),
      ).rejects.toThrow('db connection lost');

      const lastUpdateCall =
        updateBacktestRunByIdHandler.main.mock.calls[
          updateBacktestRunByIdHandler.main.mock.calls.length - 1
        ];
      const [finalPayload] = lastUpdateCall;

      expect(finalPayload.status).toBe(GapFinderBacktestRunStatusEnum.FAILED);
      expect(finalPayload.error).toEqual(expect.stringContaining('db connection lost'));
    });
  });

  describe('no-look-ahead (5.3, BR-GAPFINDER-015)', () => {
    it('computes the verdict/compositeScore BEFORE reading any post-asOf realized-return price', async () => {
      const callOrder: string[] = [];
      assembler.assemble.mockImplementation(async () => {
        callOrder.push('assemble');
        return {
          engineInput: ENGINE_INPUT,
          companyId: 'company-aapl',
          previousStudyId: null,
          degradation: {
            nullFilingDateExcludedCount: 0,
            peersWithoutSnapshot: [],
            pointsWithoutFxRate: [],
          },
        };
      });
      computeEngineResult.mockImplementation(() => {
        callOrder.push('computeEngineResult');
        return buildEngineResult();
      });
      realizedReturnService.resolveHorizons.mockImplementation(async () => {
        callOrder.push('resolveHorizons');
        return { fwdReturn6M: 0.05, fwdReturn12M: 0.1, fwdReturn24M: 0.2 };
      });

      await runner.main({
        tickers: ['AAPL'],
        universe: 'AAPL',
        periodStart: '2016-01-01',
        periodEnd: '2016-03-31',
      });

      expect(callOrder).toEqual(['assemble', 'computeEngineResult', 'resolveHorizons']);
    });
  });

  describe('unsupported rebalance cadence — rejected at the door (FIX 3)', () => {
    it('rejects with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: '2016-01-01',
          periodEnd: '2016-12-31',
          rebalance: 'MONTHLY',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('empty/inverted period — rejected at the door (FIX 5)', () => {
    it('an inverted period (periodEnd < periodStart) rejects with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: '2016-06-30',
          periodEnd: '2016-01-01',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });

    it('a period with no quarter-end inside it (zero walk-forward dates) rejects with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: '2016-01-02',
          periodEnd: '2016-01-05',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('structural request validation (FIX 6 — no global ValidationPipe/class-validator in this app)', () => {
    it('rejects an empty tickers array with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: [],
          universe: 'AAPL',
          periodStart: '2016-01-01',
          periodEnd: '2016-03-31',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });

    it('rejects a non-array tickers value with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: 'AAPL' as unknown as string[],
          universe: 'AAPL',
          periodStart: '2016-01-01',
          periodEnd: '2016-03-31',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });

    it('rejects a malformed periodStart with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: 'not-a-date',
          periodEnd: '2016-03-31',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });

    it('rejects a malformed periodEnd with a BadRequestException and creates NO run record', async () => {
      await expect(
        runner.main({
          tickers: ['AAPL'],
          universe: 'AAPL',
          periodStart: '2016-01-01',
          periodEnd: '2016/03/31',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(createBacktestRunHandler.main).not.toHaveBeenCalled();
    });
  });
});
