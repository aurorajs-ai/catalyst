import { GapFinderStudyRunCurrentStepEnum, GapFinderStudyRunStatusEnum } from '@api/graphql';
import { PeerCurationService } from '@app/gap-finder/ai';
import { GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { ComputeStudyHandler } from '@app/gap-finder/engine/application';
import { IngestionService } from '@app/gap-finder/ingestion/application';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
} from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import {
  GapFinderCreateStudyRunHandler,
  GapFinderUpdateStudyRunByIdHandler,
} from '@app/gap-finder/study-run';
import {
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LaunchStudyHandler } from './launch-study.handler';

const DAY_MS = 24 * 60 * 60 * 1000;

/** ISO date (yyyy-MM-dd), `daysAgo` calendar days before today, normalized to UTC midnight. */
function isoDateDaysAgo(daysAgo: number): string {
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
  return new Date(today.getTime() - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

describe('LaunchStudyHandler', () => {
  let handler: LaunchStudyHandler;

  const profileProvider = { getProfile: jest.fn() };
  const peersProvider = { getPeers: jest.fn() };
  const getCompaniesHandler = { main: jest.fn() };
  const getStudiesHandler = { main: jest.fn() };
  const createStudyRunHandler = { main: jest.fn() };
  const updateStudyRunByIdHandler = { main: jest.fn() };
  const ingestionService = { ingestTicker: jest.fn() };
  const computeStudyHandler = { main: jest.fn() };
  const getPeerGroupsHandler = { main: jest.fn() };
  const peerCurationService = { curate: jest.fn(), canCurate: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        LaunchStudyHandler,
        { provide: GAP_FINDER_PROFILE_PROVIDER, useValue: profileProvider },
        { provide: GAP_FINDER_PEERS_PROVIDER, useValue: peersProvider },
        { provide: GapFinderGetCompaniesHandler, useValue: getCompaniesHandler },
        { provide: GapFinderGetStudiesHandler, useValue: getStudiesHandler },
        { provide: GapFinderCreateStudyRunHandler, useValue: createStudyRunHandler },
        { provide: GapFinderUpdateStudyRunByIdHandler, useValue: updateStudyRunByIdHandler },
        { provide: IngestionService, useValue: ingestionService },
        { provide: ComputeStudyHandler, useValue: computeStudyHandler },
        { provide: GapFinderGetPeerGroupsHandler, useValue: getPeerGroupsHandler },
        { provide: PeerCurationService, useValue: peerCurationService },
      ],
    }).compile();

    handler = moduleRef.get(LaunchStudyHandler);

    profileProvider.getProfile.mockResolvedValue({
      assetId: { ticker: 'AAPL', exchange: 'NASDAQ' },
      name: 'Apple Inc.',
      reportingCurrency: 'USD',
    });
    getCompaniesHandler.main.mockResolvedValue([]);
    getStudiesHandler.main.mockResolvedValue([]);
    createStudyRunHandler.main.mockResolvedValue({ id: 'run-1' });
    updateStudyRunByIdHandler.main.mockResolvedValue({});
    ingestionService.ingestTicker.mockResolvedValue({});
    computeStudyHandler.main.mockResolvedValue({ studyId: 'study-new' });
    getPeerGroupsHandler.main.mockResolvedValue([]);
    peerCurationService.curate.mockResolvedValue(undefined);
    peerCurationService.canCurate.mockResolvedValue(true);
  });

  describe('assertValidInput', () => {
    it('rejects a null payload', async () => {
      await expect(handler.main(null)).rejects.toThrow(BadRequestException);
    });

    it('rejects an empty ticker', async () => {
      await expect(handler.main({ ticker: '', origin: 'MANUAL' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects an origin outside the enum', async () => {
      await expect(
        handler.main({ ticker: 'AAPL', origin: 'NOT_A_REAL_ORIGIN' as never }),
      ).rejects.toThrow(BadRequestException);
    });

    it('does not create a run for a malformed payload', async () => {
      await expect(handler.main({ ticker: '', origin: 'MANUAL' })).rejects.toThrow();
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('live ticker validation gate', () => {
    it('maps an unknown ticker (SourceNotFoundError) to 422 and creates no run', async () => {
      profileProvider.getProfile.mockRejectedValue(new SourceNotFoundError('fmp', 'GHOST'));

      await expect(handler.main({ ticker: 'GHOST', origin: 'MANUAL' })).rejects.toThrow(
        UnprocessableEntityException,
      );
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });

    it('maps a down source to 503 and creates no run', async () => {
      profileProvider.getProfile.mockRejectedValue(new SourceDownError('fmp'));

      await expect(handler.main({ ticker: 'AAPL', origin: 'MANUAL' })).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });

    it('maps a rate-limited source to 503 and creates no run', async () => {
      profileProvider.getProfile.mockRejectedValue(new SourceRateLimitedError('fmp'));

      await expect(handler.main({ ticker: 'AAPL', origin: 'MANUAL' })).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });

    it('proceeds to the dedupe gate for a ticker the source recognizes', async () => {
      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });

      expect(getCompaniesHandler.main).toHaveBeenCalled();
    });
  });

  describe('FR-15 recent-study dedupe gate', () => {
    it('SKIPPED — a 12-day-old study with force=false blocks the launch (no run created)', async () => {
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getStudiesHandler.main.mockResolvedValue([
        { id: 'study-old', studyDate: isoDateDaysAgo(12), verdict: 'UNDERVALUED' },
      ]);

      const response = await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });

      expect(response).toEqual({
        runId: null,
        status: 'SKIPPED',
        existingRecentStudy: {
          studyId: 'study-old',
          studyDate: isoDateDaysAgo(12),
          verdict: 'UNDERVALUED',
        },
      });
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });

    it('force=true overrides the dedupe gate and proceeds to create a run', async () => {
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getStudiesHandler.main.mockResolvedValue([
        { id: 'study-old', studyDate: isoDateDaysAgo(12), verdict: 'UNDERVALUED' },
      ]);

      const response = await handler.main({ ticker: 'AAPL', origin: 'MANUAL', force: true });

      expect(response.status).toBe('QUEUED');
      expect(response.runId).toBe('run-1');
      expect(response.existingRecentStudy).toEqual({
        studyId: 'study-old',
        studyDate: isoDateDaysAgo(12),
        verdict: 'UNDERVALUED',
      });
      expect(createStudyRunHandler.main).toHaveBeenCalledTimes(1);
    });

    it('exactly-30-days boundary proceeds (does NOT block)', async () => {
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getStudiesHandler.main.mockResolvedValue([
        { id: 'study-30', studyDate: isoDateDaysAgo(30), verdict: 'FAIRLY_VALUED' },
      ]);

      const response = await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });

      expect(response.status).toBe('QUEUED');
      expect(createStudyRunHandler.main).toHaveBeenCalledTimes(1);
    });

    it('no company row (never ingested) proceeds — no dedupe possible', async () => {
      getCompaniesHandler.main.mockResolvedValue([]);

      const response = await handler.main({ ticker: 'NEWCO', origin: 'MANUAL' });

      expect(response.status).toBe('QUEUED');
      expect(response.existingRecentStudy).toBeNull();
      expect(getStudiesHandler.main).not.toHaveBeenCalled();
    });

    it('company exists but has no prior study proceeds', async () => {
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getStudiesHandler.main.mockResolvedValue([]);

      const response = await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });

      expect(response.status).toBe('QUEUED');
      expect(response.existingRecentStudy).toBeNull();
    });
  });

  describe('study_run creation (proceeding path)', () => {
    it('creates the run QUEUED with the given origin/note/ticker and startedAt', async () => {
      await handler.main({ ticker: 'aapl', origin: 'IDEA', note: 'dataroma pick' });

      expect(createStudyRunHandler.main).toHaveBeenCalledTimes(1);
      const [payload] = createStudyRunHandler.main.mock.calls[0];
      expect(payload).toMatchObject({
        ticker: 'AAPL',
        origin: 'IDEA',
        note: 'dataroma pick',
        status: GapFinderStudyRunStatusEnum.QUEUED,
        currentStep: null,
        studyId: null,
      });
      expect(typeof payload.startedAt).toBe('string');
    });

    it('returns {runId, status: QUEUED} BEFORE the background pipeline completes (fire-and-forget)', async () => {
      let resolveIngest!: () => void;
      ingestionService.ingestTicker.mockReturnValue(
        new Promise((resolve) => {
          resolveIngest = () => resolve({});
        }),
      );

      const response = await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });

      expect(response).toEqual({ runId: 'run-1', status: 'QUEUED', existingRecentStudy: null });
      // the background pipeline has NOT reached ingestion completion yet at this point
      expect(computeStudyHandler.main).not.toHaveBeenCalled();
      resolveIngest();
    });
  });

  describe('background pipeline (runPipeline)', () => {
    function flush(): Promise<void> {
      return new Promise((resolve) => setImmediate(resolve));
    }

    it('transitions currentStep INGESTION -> PEERS -> CALCULATION -> PERSISTENCE and ends DONE with studyId', async () => {
      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const currentSteps = updateStudyRunByIdHandler.main.mock.calls.map(
        ([payload]: [
          { currentStep?: string | null; status?: string; studyId?: string; finishedAt?: string },
        ]) => payload,
      );

      expect(currentSteps[0]).toMatchObject({
        id: 'run-1',
        status: GapFinderStudyRunStatusEnum.RUNNING,
        currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
      });
      expect(currentSteps[1]).toMatchObject({
        id: 'run-1',
        currentStep: GapFinderStudyRunCurrentStepEnum.PEERS,
      });
      expect(currentSteps[2]).toMatchObject({
        id: 'run-1',
        currentStep: GapFinderStudyRunCurrentStepEnum.CALCULATION,
      });
      expect(currentSteps[3]).toMatchObject({
        id: 'run-1',
        currentStep: GapFinderStudyRunCurrentStepEnum.PERSISTENCE,
      });
      expect(currentSteps[4]).toMatchObject({
        id: 'run-1',
        status: GapFinderStudyRunStatusEnum.DONE,
        currentStep: null,
        studyId: 'study-new',
      });
      expect(typeof currentSteps[4].finishedAt).toBe('string');
      expect(ingestionService.ingestTicker).toHaveBeenCalledWith(
        { ticker: 'AAPL', force: false, peerOverrides: undefined },
        undefined,
      );
      expect(computeStudyHandler.main).toHaveBeenCalledWith(
        { ticker: 'AAPL', force: false },
        undefined,
      );
    });

    it('writes PEERS (now that it has a layer) but never SENTIMENT or AI_ANALYSIS as currentStep', async () => {
      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const writtenSteps = updateStudyRunByIdHandler.main.mock.calls
        .map(([payload]: [{ currentStep?: string | null }]) => payload.currentStep)
        .filter((step: unknown) => step !== undefined && step !== null);

      expect(writtenSteps).toEqual([
        GapFinderStudyRunCurrentStepEnum.INGESTION,
        GapFinderStudyRunCurrentStepEnum.PEERS,
        GapFinderStudyRunCurrentStepEnum.CALCULATION,
        GapFinderStudyRunCurrentStepEnum.PERSISTENCE,
      ]);
      expect(writtenSteps).not.toContain('SENTIMENT');
      expect(writtenSteps).not.toContain('AI_ANALYSIS');
    });

    it('loads the active peer_group candidates and calls PeerCurationService.curate', async () => {
      getCompaniesHandler.main.mockImplementation(
        (queryStatement: { where?: { ticker?: unknown; id?: { in?: string[] } } }) => {
          if (queryStatement?.where?.id) {
            return Promise.resolve([{ id: 'peer-company-1', ticker: 'MSFT' }]);
          }
          return Promise.resolve([{ id: 'company-1', ticker: 'AAPL' }]);
        },
      );
      getPeerGroupsHandler.main.mockResolvedValue([
        { id: 'pg-1', companyId: 'company-1', peerCompanyId: 'peer-company-1', isActive: true },
      ]);

      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      expect(getPeerGroupsHandler.main).toHaveBeenCalledWith(
        { where: { companyId: { eq: 'company-1' }, isActive: { eq: true } } },
        undefined,
        undefined,
      );
      expect(peerCurationService.curate).toHaveBeenCalledWith(
        { ticker: 'AAPL' },
        [{ peerGroupId: 'pg-1', ticker: 'MSFT' }],
        'run-1',
        undefined,
      );
    });

    it('F3 fix (BR-018 honesty): when curation is a guaranteed no-op (no ai_task_config row), PEERS is NEVER written and curate() is never called', async () => {
      peerCurationService.canCurate.mockResolvedValue(false);
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getPeerGroupsHandler.main.mockResolvedValue([
        { id: 'pg-1', companyId: 'company-1', peerCompanyId: 'peer-company-1', isActive: true },
      ]);

      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const writtenSteps = updateStudyRunByIdHandler.main.mock.calls
        .map(([payload]: [{ currentStep?: string | null }]) => payload.currentStep)
        .filter((step: unknown) => step !== undefined && step !== null);

      expect(writtenSteps).toEqual([
        GapFinderStudyRunCurrentStepEnum.INGESTION,
        GapFinderStudyRunCurrentStepEnum.CALCULATION,
        GapFinderStudyRunCurrentStepEnum.PERSISTENCE,
      ]);
      expect(peerCurationService.curate).not.toHaveBeenCalled();
      expect(getPeerGroupsHandler.main).not.toHaveBeenCalled();

      const lastCall =
        updateStudyRunByIdHandler.main.mock.calls[
          updateStudyRunByIdHandler.main.mock.calls.length - 1
        ];
      expect(lastCall[0]).toMatchObject({ status: GapFinderStudyRunStatusEnum.DONE });
    });

    it('F3 fix (BR-018 honesty): when curation IS resolvable, PEERS is written before curate() is invoked', async () => {
      peerCurationService.canCurate.mockResolvedValue(true);
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getPeerGroupsHandler.main.mockResolvedValue([
        { id: 'pg-1', companyId: 'company-1', peerCompanyId: 'peer-company-1', isActive: true },
      ]);

      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const writtenSteps = updateStudyRunByIdHandler.main.mock.calls
        .map(([payload]: [{ currentStep?: string | null }]) => payload.currentStep)
        .filter((step: unknown) => step !== undefined && step !== null);

      expect(writtenSteps).toContain(GapFinderStudyRunCurrentStepEnum.PEERS);
      expect(peerCurationService.curate).toHaveBeenCalled();
    });

    it('a curation degradation (PeerCurationService rejects unexpectedly) still reaches DONE', async () => {
      getCompaniesHandler.main.mockResolvedValue([{ id: 'company-1', ticker: 'AAPL' }]);
      getPeerGroupsHandler.main.mockResolvedValue([
        { id: 'pg-1', companyId: 'company-1', peerCompanyId: 'peer-company-1', isActive: true },
      ]);
      peerCurationService.curate.mockRejectedValue(new Error('unexpected curation failure'));

      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const lastCall =
        updateStudyRunByIdHandler.main.mock.calls[
          updateStudyRunByIdHandler.main.mock.calls.length - 1
        ];
      expect(lastCall[0]).toMatchObject({ status: GapFinderStudyRunStatusEnum.DONE });
      expect(computeStudyHandler.main).toHaveBeenCalled();
    });

    it('a failing ingestion step marks the run FAILED with the error and does NOT re-throw (no unhandled rejection)', async () => {
      ingestionService.ingestTicker.mockRejectedValue(new Error('FMP down'));

      await expect(handler.main({ ticker: 'AAPL', origin: 'MANUAL' })).resolves.toMatchObject({
        status: 'QUEUED',
      });
      await flush();
      await flush();

      const lastCall =
        updateStudyRunByIdHandler.main.mock.calls[
          updateStudyRunByIdHandler.main.mock.calls.length - 1
        ];
      expect(lastCall[0]).toMatchObject({
        id: 'run-1',
        status: GapFinderStudyRunStatusEnum.FAILED,
        currentStep: null,
        error: expect.stringContaining('FMP down'),
      });
      expect(typeof lastCall[0].finishedAt).toBe('string');
      expect(computeStudyHandler.main).not.toHaveBeenCalled();
    });

    it('a failing compute step marks the run FAILED (never left RUNNING)', async () => {
      computeStudyHandler.main.mockRejectedValue(new Error('not rated'));

      await handler.main({ ticker: 'AAPL', origin: 'MANUAL' });
      await flush();
      await flush();

      const statuses = updateStudyRunByIdHandler.main.mock.calls
        .map(([payload]: [{ status?: string }]) => payload.status)
        .filter((status: unknown) => status !== undefined);
      // RUNNING is written once, at the start; the run never reaches DONE.
      expect(statuses).toEqual([
        GapFinderStudyRunStatusEnum.RUNNING,
        GapFinderStudyRunStatusEnum.FAILED,
      ]);
      const lastCall =
        updateStudyRunByIdHandler.main.mock.calls[
          updateStudyRunByIdHandler.main.mock.calls.length - 1
        ];
      expect(lastCall[0].status).toBe(GapFinderStudyRunStatusEnum.FAILED);
    });

    it('forwards peerOverrides to ingestTicker', async () => {
      await handler.main({
        ticker: 'AAPL',
        origin: 'MANUAL',
        peerOverrides: { add: ['MSFT'], remove: ['GOOG'] },
      });
      await flush();

      expect(ingestionService.ingestTicker).toHaveBeenCalledWith(
        { ticker: 'AAPL', force: false, peerOverrides: { add: ['MSFT'], remove: ['GOOG'] } },
        undefined,
      );
    });
  });

  describe('validateTicker', () => {
    it('returns {valid:true, name, exchange, currency} for a known ticker', async () => {
      const result = await handler.validateTicker('AAPL');

      expect(result).toEqual({
        valid: true,
        name: 'Apple Inc.',
        exchange: 'NASDAQ',
        currency: 'USD',
      });
    });

    it('returns {valid:false} for an unknown ticker — no run created', async () => {
      profileProvider.getProfile.mockRejectedValue(new SourceNotFoundError('fmp', 'GHOST'));

      const result = await handler.validateTicker('GHOST');

      expect(result).toEqual({ valid: false });
      expect(createStudyRunHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('peersPreview', () => {
    it('maps PeersProvider.getPeers to {peers:[{ticker}]}, excluding the ticker itself', async () => {
      peersProvider.getPeers.mockResolvedValue([
        { ticker: 'AAPL' },
        { ticker: 'MSFT' },
        { ticker: 'GOOG' },
      ]);

      const result = await handler.peersPreview('AAPL');

      expect(result).toEqual({ peers: [{ ticker: 'MSFT' }, { ticker: 'GOOG' }] });
    });
  });
});
