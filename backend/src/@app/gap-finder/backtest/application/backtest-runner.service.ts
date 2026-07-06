import {
  GapFinderBacktestResultVerdictEnum,
  GapFinderBacktestRunStatusEnum,
  GapFinderCreateBacktestResultInput,
} from '@api/graphql';
import { GapFinderCreateBacktestResultHandler } from '@app/gap-finder/backtest-result';
import {
  GapFinderCreateBacktestRunHandler,
  GapFinderUpdateBacktestRunByIdHandler,
} from '@app/gap-finder/backtest-run';
import {
  EngineAssembly,
  EngineInputAssembler,
  MissingMarketSnapshotError,
} from '@app/gap-finder/engine/application';
import { ENGINE_PARAMETERS, Verdict } from '@app/gap-finder/engine/domain';
import {
  BacktestMetricsRow,
  computeBacktestMetrics,
} from '@app/gap-finder/engine/domain/calculators/backtest-metrics';
import { computeEngineResult } from '@app/gap-finder/engine/domain/compute-engine-result';
import { EngineResult } from '@app/gap-finder/engine/domain/models';
import {
  gapFinderExpandWalkForwardDates,
  UnsupportedRebalanceCadenceError,
} from '@app/gap-finder/engine/shared/functions';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  BacktestCoverage,
  BacktestReport,
  RunBacktestRequest,
  RunBacktestResponse,
} from './backtest-runner.types';
import { GapFinderRealizedReturnService } from './gap-finder-realized-return.service';

const DEFAULT_REBALANCE = 'QUARTERLY';

/** `periodStart`/`periodEnd` wire format — `yyyy-MM-dd`, the same shape the DTO documents. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** One computed (asOf, ticker) cut, kept in memory just long enough to build the report (D6/D7). */
interface WrittenRow {
  asOf: string;
  verdict: Verdict;
  compositeScore: number;
  fwdReturn6M: number | null;
  fwdReturn12M: number | null;
  fwdReturn24M: number | null;
}

/**
 * Walk-forward backtest runner (design D1-D3, D8): BC infrastructure service, NOT exported from
 * the module (token-retention.service.ts pattern) — a provider consumed only by the REST
 * transport that kicks a run. For each `asOf × ticker` cut it calls `assembler.assemble` and
 * `computeEngineResult` DIRECTLY (D1) — never `ComputeStudyHandler`, whose 422-on-notRated and
 * live-mode persistence belong to the HTTP transport, not a batch runner. `engine/domain/` is
 * CONSUMED here, never modified (D9) — this class imports the pure core, it does not touch it.
 */
@Injectable()
export class BacktestRunner {
  constructor(
    private readonly assembler: EngineInputAssembler,
    private readonly realizedReturnService: GapFinderRealizedReturnService,
    private readonly createBacktestRunHandler: GapFinderCreateBacktestRunHandler,
    private readonly updateBacktestRunByIdHandler: GapFinderUpdateBacktestRunByIdHandler,
    private readonly createBacktestResultHandler: GapFinderCreateBacktestResultHandler,
  ) {}

  async main(request: RunBacktestRequest, handlerMeta?: HandlerMeta): Promise<RunBacktestResponse> {
    this.assertValidRequest(request);

    const rebalance = request.rebalance ?? DEFAULT_REBALANCE;
    const asOfDates = this.expandWalkForwardDatesOrThrow(
      request.periodStart,
      request.periodEnd,
      rebalance,
    );
    const total = asOfDates.length * request.tickers.length;

    const backtestRun = await this.createBacktestRunHandler.main(
      {
        id: uuid(),
        engineVersion: ENGINE_PARAMETERS.version,
        universe: request.universe,
        periodStart: request.periodStart,
        periodEnd: request.periodEnd,
        rebalance,
        params: request.params ?? null,
        status: GapFinderBacktestRunStatusEnum.QUEUED,
        startedAt: new Date().toISOString(),
      },
      handlerMeta,
    );

    await this.updateBacktestRunByIdHandler.main(
      {
        id: backtestRun.id,
        status: GapFinderBacktestRunStatusEnum.RUNNING,
        currentStep: `0/${total}`,
      },
      undefined,
      handlerMeta,
    );

    try {
      const { writtenRows, coverage } = await this.runWalkForward(
        backtestRun.id,
        asOfDates,
        request.tickers,
        total,
        handlerMeta,
      );

      const report = this.buildReport(writtenRows, coverage);

      await this.updateBacktestRunByIdHandler.main(
        {
          id: backtestRun.id,
          status: GapFinderBacktestRunStatusEnum.DONE,
          currentStep: null,
          finishedAt: new Date().toISOString(),
          params: { ...(request.params ?? {}), report },
        },
        undefined,
        handlerMeta,
      );

      return { backtestRunId: backtestRun.id, status: 'DONE', report };
    } catch (error) {
      const message = `${(error as Error).name}: ${(error as Error).message}`;

      await this.updateBacktestRunByIdHandler.main(
        {
          id: backtestRun.id,
          status: GapFinderBacktestRunStatusEnum.FAILED,
          currentStep: null,
          finishedAt: new Date().toISOString(),
          error: message,
        },
        undefined,
        handlerMeta,
      );

      throw error;
    }
  }

  /**
   * The walk-forward loop proper (D1-D3, D2, no-look-ahead/BR-GAPFINDER-015). Per cut: assemble
   * + compute FIRST (using only `≤ asOf` data), THEN — only for a computable result — resolve the
   * realized return from POST-asOf prices. The realized return is never read before the verdict
   * is decided, and never feeds back into `computeEngineResult`.
   *
   * `assemble`/`computeEngineResult` are wrapped per-cut: a `MissingMarketSnapshotError` means the
   * TARGET has no way to be priced at this one `asOf` (e.g. it IPO'd later in the walk-forward
   * window, so no historical price exists yet for the earlier cuts) — that is a per-cut data gap,
   * not a run failure, and is counted exactly like a `notRated` verdict (skip, keep going). Any
   * other error (a real infrastructure failure, or the ticker never being ingested at all via
   * `CompanyNotIngestedError`) still propagates to fail the whole run: `CompanyNotIngestedError` is
   * asOf-INDEPENDENT — it would repeat identically for every cut of that ticker across the entire
   * window — so swallowing it would silently drop a ticker's full coverage instead of surfacing what
   * is almost always a bad ticker or a missing ingestion step.
   */
  private async runWalkForward(
    backtestRunId: string,
    asOfDates: string[],
    tickers: string[],
    total: number,
    handlerMeta?: HandlerMeta,
  ): Promise<{ writtenRows: WrittenRow[]; coverage: BacktestCoverage }> {
    const writtenRows: WrittenRow[] = [];
    let computed = 0;
    let skipped = 0;
    let cursor = 0;

    for (const asOf of asOfDates) {
      for (const ticker of tickers) {
        cursor += 1;

        await this.updateBacktestRunByIdHandler.main(
          { id: backtestRunId, currentStep: `${asOf} · ${cursor}/${total} (${ticker})` },
          undefined,
          handlerMeta,
        );

        let assembly: EngineAssembly;
        let result: EngineResult;

        try {
          assembly = await this.assembler.assemble({ ticker, asOfDate: asOf });
          result = computeEngineResult(assembly.engineInput);
        } catch (error) {
          if (error instanceof MissingMarketSnapshotError) {
            skipped += 1;
            continue;
          }
          throw error;
        }

        if (result.notRated) {
          skipped += 1;
          continue;
        }

        const horizons = await this.realizedReturnService.resolveHorizons(assembly.companyId, asOf);

        const payload: GapFinderCreateBacktestResultInput = {
          id: uuid(),
          backtestRunId,
          asOf,
          companyId: assembly.companyId,
          verdict: GapFinderBacktestResultVerdictEnum[result.verdict],
          compositeScore: result.compositeScore,
          fwdReturn6M: horizons.fwdReturn6M,
          fwdReturn12M: horizons.fwdReturn12M,
          fwdReturn24M: horizons.fwdReturn24M,
          sectorReturn12M: null,
          marketReturn12M: null,
        };

        await this.createBacktestResultHandler.main(payload, handlerMeta);

        writtenRows.push({
          asOf,
          verdict: result.verdict,
          compositeScore: result.compositeScore,
          fwdReturn6M: horizons.fwdReturn6M,
          fwdReturn12M: horizons.fwdReturn12M,
          fwdReturn24M: horizons.fwdReturn24M,
        });
        computed += 1;
      }
    }

    return { writtenRows, coverage: { total, computed, skipped } };
  }

  /**
   * Design D6/D7: `computeBacktestMetrics` is horizon-agnostic, so it runs ONCE PER horizon —
   * the same written rows, mapped through a different `fwdReturn*` field each time. Scoped to
   * this run's `engineVersion` alone (FR-34).
   */
  private buildReport(writtenRows: WrittenRow[], coverage: BacktestCoverage): BacktestReport {
    const toMetricsRows = (pickReturn: (row: WrittenRow) => number | null): BacktestMetricsRow[] =>
      writtenRows.map((row) => ({
        asOf: row.asOf,
        verdict: row.verdict,
        compositeScore: row.compositeScore,
        fwdReturn: pickReturn(row),
      }));

    return {
      engineVersion: ENGINE_PARAMETERS.version,
      coverage,
      horizons: {
        fwdReturn6M: computeBacktestMetrics(toMetricsRows((row) => row.fwdReturn6M)),
        fwdReturn12M: computeBacktestMetrics(toMetricsRows((row) => row.fwdReturn12M)),
        fwdReturn24M: computeBacktestMetrics(toMetricsRows((row) => row.fwdReturn24M)),
      },
    };
  }

  /**
   * Structural payload validation (`assertValidInput` pattern, mirrored from
   * `ComputeStudyHandler`/`IngestTickerHandler`). This app has NO global `ValidationPipe` and no
   * `class-validator` dependency — payload validation is a handler/service concern here, so a
   * malformed request must surface as 400 from HERE, never as a downstream TypeError-turned-500
   * or, worse, a silently-accepted request that produces a vacuous DONE run (FIX 5).
   */
  private assertValidRequest(request: RunBacktestRequest): void {
    if (
      !Array.isArray(request.tickers) ||
      request.tickers.length === 0 ||
      !request.tickers.every((ticker) => typeof ticker === 'string' && ticker.trim().length > 0)
    ) {
      throw new BadRequestException({
        message: 'tickers must be a non-empty array of non-empty strings',
        translation: 'gapFinder.error.backtestTickersRequired',
      });
    }

    if (typeof request.periodStart !== 'string' || !ISO_DATE_PATTERN.test(request.periodStart)) {
      throw new BadRequestException({
        message: 'periodStart must be an ISO date (yyyy-MM-dd)',
        translation: 'gapFinder.error.backtestPeriodStartInvalid',
      });
    }

    if (typeof request.periodEnd !== 'string' || !ISO_DATE_PATTERN.test(request.periodEnd)) {
      throw new BadRequestException({
        message: 'periodEnd must be an ISO date (yyyy-MM-dd)',
        translation: 'gapFinder.error.backtestPeriodEndInvalid',
      });
    }
  }

  /**
   * Wraps `gapFinderExpandWalkForwardDates` with the two caller-input rejections this runner
   * owns (FIX 3 + FIX 5), BOTH ahead of `createBacktestRunHandler.main` — a caller mistake gets
   * rejected at the door, not a persisted run record:
   *
   * - An unsupported `rebalance` cadence throws `UnsupportedRebalanceCadenceError` — translated
   *   here into a `BadRequestException` (400) instead of propagating as an uncaught 500.
   * - A structurally valid but empty/inverted period (`periodEnd < periodStart`, or a period
   *   that contains no cadence boundary) expands to `[]` "asOf" dates — proceeding would reach
   *   DONE with zero coverage and a vacuously-true `isMonotonic`, which misrepresents an empty
   *   result as a clean one. Rejected outright instead.
   */
  private expandWalkForwardDatesOrThrow(
    periodStart: string,
    periodEnd: string,
    rebalance: string,
  ): string[] {
    let asOfDates: string[];

    try {
      asOfDates = gapFinderExpandWalkForwardDates(periodStart, periodEnd, rebalance);
    } catch (error) {
      if (error instanceof UnsupportedRebalanceCadenceError) {
        throw new BadRequestException({
          message: error.message,
          translation: 'gapFinder.error.backtestUnsupportedRebalance',
          placeholders: { rebalance },
        });
      }
      throw error;
    }

    if (asOfDates.length === 0) {
      throw new BadRequestException({
        message: `The period [${periodStart}, ${periodEnd}] yields no walk-forward "asOf" dates for rebalance "${rebalance}" — nothing to backtest.`,
        translation: 'gapFinder.error.backtestEmptyWalkForwardRange',
        placeholders: { periodStart, periodEnd, rebalance },
      });
    }

    return asOfDates;
  }
}
