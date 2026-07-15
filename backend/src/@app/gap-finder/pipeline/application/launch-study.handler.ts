import {
  GapFinderCreateStudyRunInput,
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunOriginEnum,
  GapFinderStudyRunStatusEnum,
} from '@api/graphql';
import { PeerCurationService } from '@app/gap-finder/ai';
import { GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { ComputeStudyHandler } from '@app/gap-finder/engine/application';
import { IngestionService } from '@app/gap-finder/ingestion/application';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import {
  buildAssetId,
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
  PeersProvider,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import {
  GapFinderCreateStudyRunHandler,
  GapFinderUpdateStudyRunByIdHandler,
} from '@app/gap-finder/study-run';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ExistingRecentStudy,
  LAUNCH_STUDY_ORIGINS,
  LaunchStudyPeerOverrides,
  LaunchStudyRequest,
  LaunchStudyResponse,
  PeersPreviewResult,
  ValidateTickerResult,
} from '../domain/pipeline.types';

/** FR-15 (design D3): a `study` younger than this window blocks a non-forced launch. */
const RECENT_STUDY_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Composite handler fronting the study-pipeline launch flow (design D1-D3, D7, HR-FLOWS-001):
 * SYNCHRONOUS gate (validate → dedupe → create `study_run` QUEUED) that returns immediately,
 * plus the fire-and-forget background pipeline (ingestion → calculation → persistence). Also
 * hosts the two read-only ops (`validateTicker`, `peersPreview`) that back the launch form.
 * Transports (GraphQL resolvers) stay parse-only and MUST NOT replicate any of this — see
 * `catalyst-handler-composer` "Composite handlers".
 */
@Injectable()
export class LaunchStudyHandler {
  private readonly logger = new Logger(LaunchStudyHandler.name);

  constructor(
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
    @Inject(GAP_FINDER_PEERS_PROVIDER)
    private readonly peersProvider: PeersProvider,
    private readonly getCompaniesHandler: GapFinderGetCompaniesHandler,
    private readonly getStudiesHandler: GapFinderGetStudiesHandler,
    private readonly createStudyRunHandler: GapFinderCreateStudyRunHandler,
    private readonly updateStudyRunByIdHandler: GapFinderUpdateStudyRunByIdHandler,
    private readonly ingestionService: IngestionService,
    private readonly computeStudyHandler: ComputeStudyHandler,
    private readonly getPeerGroupsHandler: GapFinderGetPeerGroupsHandler,
    private readonly peerCurationService: PeerCurationService,
  ) {}

  async main(request: LaunchStudyRequest, handlerMeta?: HandlerMeta): Promise<LaunchStudyResponse> {
    this.assertValidInput(request);

    const ticker = request.ticker.trim().toUpperCase();

    await this.assertTickerExists(ticker);

    const existingRecentStudy = await this.resolveExistingRecentStudy(ticker, handlerMeta);
    const force = request.force ?? false;

    if (existingRecentStudy && !force && this.isWithinRecentWindow(existingRecentStudy.studyDate)) {
      return { runId: null, status: 'SKIPPED', existingRecentStudy };
    }

    const createPayload: GapFinderCreateStudyRunInput = {
      id: uuid(),
      ticker,
      origin: GapFinderStudyRunOriginEnum[request.origin],
      note: request.note ?? null,
      status: GapFinderStudyRunStatusEnum.QUEUED,
      currentStep: null,
      studyId: null,
      startedAt: new Date().toISOString(),
    };
    const studyRun = await this.createStudyRunHandler.main(createPayload, handlerMeta);
    const runId = studyRun.id;

    // ADR-007 / design D3: fire-and-forget in the SAME process — never awaited. `runPipeline`
    // catches every error internally and marks the run FAILED; the `.catch` here is a pure
    // safety net (it should never actually fire) so a floating promise never surfaces an
    // unhandled rejection.
    setImmediate(() => {
      this.runPipeline(runId, ticker, force, request.peerOverrides, handlerMeta).catch(
        () => undefined,
      );
    });

    return { runId, status: 'QUEUED', existingRecentStudy };
  }

  async validateTicker(ticker: string): Promise<ValidateTickerResult> {
    try {
      const profile = await this.profileProvider.getProfile(buildAssetId({ ticker }));

      return {
        valid: true,
        name: profile.name,
        exchange: profile.assetId.exchange,
        currency: profile.reportingCurrency,
      };
    } catch (error) {
      if (error instanceof SourceNotFoundError) {
        return { valid: false };
      }

      throw this.mapSourceError(error, ticker);
    }
  }

  async peersPreview(ticker: string): Promise<PeersPreviewResult> {
    const assetId = buildAssetId({ ticker });
    const peers = await this.peersProvider.getPeers(assetId);

    return {
      peers: peers
        .filter((peer) => peer.ticker !== assetId.ticker)
        .map((peer) => ({ ticker: peer.ticker })),
    };
  }

  /**
   * Background pipeline (design D3-D4): transitions `currentStep` through the ONLY steps
   * backed by real work — INGESTION → PEERS (only when curation is configured, gated by
   * canCurate) → CALCULATION → PERSISTENCE — never SENTIMENT/AI_ANALYSIS (no layer behind
   * them yet, honest progress). Any thrown
   * error marks the run FAILED with the error message and is NOT re-thrown — the background has
   * no one to propagate to (design D5).
   */
  private async runPipeline(
    runId: string,
    ticker: string,
    force: boolean,
    peerOverrides: LaunchStudyPeerOverrides | undefined,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    try {
      await this.updateStudyRunByIdHandler.main(
        {
          id: runId,
          status: GapFinderStudyRunStatusEnum.RUNNING,
          currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
        },
        undefined,
        handlerMeta,
      );

      await this.ingestionService.ingestTicker({ ticker, force, peerOverrides }, handlerMeta);

      // BR-018 honesty (F3 fix): `canCurate()` is a cheap DB read (no LLM call) that tells us
      // WHETHER curation is even resolvable BEFORE claiming `currentStep: PEERS`. When it is a
      // guaranteed no-op (no `ai_task_config` row for the task), PEERS is skipped ENTIRELY —
      // `study_run.currentStep` must never claim work that cannot happen. When it IS resolvable,
      // PEERS is written FIRST, then curation is attempted — a mid-call failure AFTER that point
      // still leaves PEERS written, which is honest (real work was attempted).
      if (await this.peerCurationService.canCurate()) {
        await this.updateStudyRunByIdHandler.main(
          { id: runId, currentStep: GapFinderStudyRunCurrentStepEnum.PEERS },
          undefined,
          handlerMeta,
        );

        await this.curatePeers(runId, ticker, handlerMeta);
      } else {
        this.logger.debug(
          `Peer curation skipped for run "${runId}" (${ticker}) — no ai_task_config row for ` +
            '"peer-curation"; PEERS step not written (BR-GAPFINDER-018).',
        );
      }

      await this.updateStudyRunByIdHandler.main(
        { id: runId, currentStep: GapFinderStudyRunCurrentStepEnum.CALCULATION },
        undefined,
        handlerMeta,
      );

      const { studyId } = await this.computeStudyHandler.main({ ticker, force }, handlerMeta);

      await this.updateStudyRunByIdHandler.main(
        { id: runId, currentStep: GapFinderStudyRunCurrentStepEnum.PERSISTENCE },
        undefined,
        handlerMeta,
      );

      await this.updateStudyRunByIdHandler.main(
        {
          id: runId,
          status: GapFinderStudyRunStatusEnum.DONE,
          currentStep: null,
          studyId,
          finishedAt: new Date().toISOString(),
        },
        undefined,
        handlerMeta,
      );
    } catch (error) {
      const message = `${(error as Error).name}: ${(error as Error).message}`;

      await this.updateStudyRunByIdHandler.main(
        {
          id: runId,
          status: GapFinderStudyRunStatusEnum.FAILED,
          currentStep: null,
          error: message,
          finishedAt: new Date().toISOString(),
        },
        undefined,
        handlerMeta,
      );
    }
  }

  /**
   * PEERS step (design D8, BR-030): loads the target company's ACTIVE peer_group candidates
   * (already resolved by ingestion) with their peer tickers, then delegates to
   * `PeerCurationService.curate`. `PeerCurationService` already degrades internally on typed LLM
   * errors (never throws); this method ALSO wraps the whole step in a try/catch as defense in
   * depth — an unexpected error here must NEVER fail the pipeline (BR-018's escape clause makes
   * PEERS a real step, not a step that can sink the run).
   */
  private async curatePeers(
    runId: string,
    ticker: string,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    try {
      const companies = await this.getCompaniesHandler.main(
        { where: { ticker: { eq: ticker } } },
        undefined,
        handlerMeta,
      );
      const [company] = companies;

      if (!company) {
        return;
      }

      const activePeerGroups = await this.getPeerGroupsHandler.main(
        { where: { companyId: { eq: company.id }, isActive: { eq: true } } },
        undefined,
        handlerMeta,
      );

      if (activePeerGroups.length === 0) {
        return;
      }

      const peerCompanyIds = [
        ...new Set(activePeerGroups.map((peerGroup) => peerGroup.peerCompanyId)),
      ];
      const peerCompanies = await this.getCompaniesHandler.main(
        { where: { id: { in: peerCompanyIds } } },
        undefined,
        handlerMeta,
      );
      const tickerByCompanyId = new Map(
        peerCompanies.map((peerCompany) => [peerCompany.id, peerCompany.ticker]),
      );

      const candidates = activePeerGroups
        .map((peerGroup) => ({
          peerGroupId: peerGroup.id,
          ticker: tickerByCompanyId.get(peerGroup.peerCompanyId),
        }))
        .filter((candidate): candidate is { peerGroupId: string; ticker: string } =>
          Boolean(candidate.ticker),
        );

      await this.peerCurationService.curate({ ticker }, candidates, runId, handlerMeta);
    } catch (error) {
      this.logger.warn(
        `Peer curation step degraded for run "${runId}" (${ticker}) — ` +
          `${(error as Error).name}: ${(error as Error).message}. Peers left uncurated.`,
      );
    }
  }

  /**
   * Live ticker existence gate (design, "Live ticker validation gates run creation"): a source
   * 404 (`SourceNotFoundError`) is a caller mistake → 422; a down/rate-limited source is an
   * infrastructure problem → 503. Neither creates a `study_run`.
   */
  private async assertTickerExists(ticker: string): Promise<void> {
    try {
      await this.profileProvider.getProfile(buildAssetId({ ticker }));
    } catch (error) {
      throw this.mapSourceError(error, ticker);
    }
  }

  private mapSourceError(error: unknown, ticker: string): Error {
    if (error instanceof SourceNotFoundError) {
      return new UnprocessableEntityException({
        message: `Ticker "${ticker}" is not recognized by the source.`,
        translation: 'gapFinder.error.pipelineTickerNotFound',
        placeholders: { ticker },
      });
    }

    if (error instanceof SourceDownError || error instanceof SourceRateLimitedError) {
      return new ServiceUnavailableException({
        message: `Source is unavailable for ticker "${ticker}".`,
        translation: 'gapFinder.error.pipelineSourceUnavailable',
        placeholders: { ticker },
      });
    }

    return error instanceof Error ? error : new Error(String(error));
  }

  /**
   * FR-15 dedupe gate (design D3): resolves the ticker's `company` row (GET, not FIND — a
   * ticker with no company yet is "no prior study", NOT an error) and, if it exists, its most
   * recent `study` (order `studyDate desc`, `limit: 1`). Returns `null` when there is no company
   * or no prior study — the caller then always proceeds.
   */
  private async resolveExistingRecentStudy(
    ticker: string,
    handlerMeta?: HandlerMeta,
  ): Promise<ExistingRecentStudy | null> {
    const companies = await this.getCompaniesHandler.main(
      { where: { ticker: { eq: ticker } } },
      undefined,
      handlerMeta,
    );
    const [company] = companies;

    if (!company) {
      return null;
    }

    const studies = await this.getStudiesHandler.main(
      {
        where: { companyId: { eq: company.id } },
        order: [{ field: 'studyDate', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      handlerMeta,
    );
    const [latestStudy] = studies;

    if (!latestStudy) {
      return null;
    }

    return {
      studyId: latestStudy.id,
      studyDate: latestStudy.studyDate,
      verdict: latestStudy.verdict,
    };
  }

  /**
   * Calendar-day age of `studyDate` against "today", both normalized to UTC midnight so the
   * result is a clean integer independent of the time-of-day the gate runs at — the exact-30-day
   * boundary test in `launch-study.handler.spec.ts` relies on this normalization.
   */
  private isWithinRecentWindow(studyDate: string): boolean {
    const studyDateMs = Date.parse(`${studyDate.slice(0, 10)}T00:00:00.000Z`);
    const todayMs = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
    const ageDays = Math.round((todayMs - studyDateMs) / DAY_MS);

    return ageDays < RECENT_STUDY_WINDOW_DAYS;
  }

  /**
   * Structural payload validation (`assertValidInput` pattern, mirrored from
   * `ComputeStudyHandler`/`BacktestRunner`). No global `ValidationPipe` exists in this app —
   * a malformed payload must surface as 400 from HERE, never as a downstream TypeError.
   */
  private assertValidInput(request: LaunchStudyRequest): void {
    const isPlainObject =
      request !== null && typeof request === 'object' && !Array.isArray(request);

    if (!isPlainObject) {
      throw new BadRequestException({
        message: 'payload must be an object with at least a ticker and origin',
        translation: 'gapFinder.error.pipelineInvalidPayload',
      });
    }

    if (typeof request.ticker !== 'string' || request.ticker.trim().length === 0) {
      throw new BadRequestException({
        message: 'ticker must be a non-empty string',
        translation: 'gapFinder.error.pipelineTickerRequired',
      });
    }

    if (!LAUNCH_STUDY_ORIGINS.includes(request.origin)) {
      throw new BadRequestException({
        message: `origin must be one of ${LAUNCH_STUDY_ORIGINS.join(', ')}`,
        translation: 'gapFinder.error.pipelineOriginInvalid',
      });
    }

    if (request.force !== undefined && typeof request.force !== 'boolean') {
      throw new BadRequestException({
        message: 'force must be a boolean',
        translation: 'gapFinder.error.pipelineInvalidPayload',
      });
    }

    if (request.note !== undefined && typeof request.note !== 'string') {
      throw new BadRequestException({
        message: 'note must be a string',
        translation: 'gapFinder.error.pipelineInvalidPayload',
      });
    }

    if (request.peerOverrides !== undefined) {
      const overrides = request.peerOverrides;
      const isStringArray = (value: unknown): value is string[] =>
        Array.isArray(value) && value.every((entry) => typeof entry === 'string');
      const isValidOverrides =
        overrides !== null &&
        typeof overrides === 'object' &&
        (overrides.add === undefined || isStringArray(overrides.add)) &&
        (overrides.remove === undefined || isStringArray(overrides.remove));

      if (!isValidOverrides) {
        throw new BadRequestException({
          message: 'peerOverrides must be {add?, remove?} of string arrays',
          translation: 'gapFinder.error.pipelineInvalidPayload',
        });
      }
    }
  }
}
