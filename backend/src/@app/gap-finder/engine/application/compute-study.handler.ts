import {
  GapFinderCreateMarketShareInput,
  GapFinderCreateStudyInput,
  GapFinderStudyVerdictEnum,
} from '@api/graphql';
import {
  GapFinderCreateMarketShareHandler,
  GapFinderGetMarketSharesHandler,
} from '@app/gap-finder/market-share';
import { GapFinderCreateStudyHandler } from '@app/gap-finder/study';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { computeEngineResult } from '../domain/compute-engine-result';
import { EngineInput, EngineResult, GapBreakdown, MarketShareYear } from '../domain/models';
import { ComputeStudyRequest, ComputeStudyResponse } from './compute-study-response.types';
import { EngineAssemblyDegradation } from './engine-assembly.types';
import { EngineInputAssembler } from './engine-input.assembler';
import {
  CompanyNotIngestedError,
  MarketSnapshotUnavailableError,
  MissingMarketSnapshotError,
} from './engine.errors';

/**
 * Composite handler fronting the compute flow (HR-FLOWS-001): assembles the engine input,
 * runs the pure core, persists a study snapshot (live mode only — BR-GAPFINDER-004: always
 * create, never update), and translates domain errors into HTTP semantics. Transports (REST
 * controller today) stay parse-only and MUST NOT replicate any of this.
 */
@Injectable()
export class ComputeStudyHandler {
  constructor(
    private readonly assembler: EngineInputAssembler,
    private readonly createStudyHandler: GapFinderCreateStudyHandler,
    private readonly getMarketSharesHandler: GapFinderGetMarketSharesHandler,
    private readonly createMarketShareHandler: GapFinderCreateMarketShareHandler,
  ) {}

  async main(input: ComputeStudyRequest, handlerMeta?: HandlerMeta): Promise<ComputeStudyResponse> {
    this.assertValidInput(input);

    let assembly;
    try {
      assembly = await this.assembler.assemble({
        ticker: input.ticker,
        asOfDate: input.asOfDate,
        marketSnapshot: input.marketSnapshot,
      });
    } catch (error) {
      throw this.mapAssemblyError(error, input.ticker);
    }

    const { engineInput, companyId, degradation } = assembly;
    const result = computeEngineResult(engineInput);

    if (result.notRated) {
      throw new UnprocessableEntityException({
        message: `"${input.ticker}" cannot be rated: ${result.notRatedReason ?? 'insufficient computable multiples'}`,
        translation: 'gapFinder.error.engineNotRated',
        placeholders: { ticker: input.ticker, reason: result.notRatedReason ?? '' },
        // FR-18: the assembler's honest-degradation flags travel into the 422 body — a NOT_RATED
        // result caused by degraded peer snapshots (asOf mode, ADR-013) must be visible to the
        // caller as WHY, not just "0 computable multiples".
        detail: { degradation },
      });
    }

    if (input.asOfDate) {
      // D7: a counterfactual compute is never part of the historical record — no persistence.
      return { result, companyId, studyId: null, persisted: false, degradation };
    }

    const studyPayload = this.buildStudyPayload(companyId, engineInput, result, degradation);
    const study = await this.createStudyHandler.main(studyPayload, handlerMeta);

    await this.persistMarketShare(
      companyId,
      engineInput.peerGroupHash,
      result.engineVersion,
      result.marketShare,
      handlerMeta,
    );

    return { result, companyId, studyId: study.id, persisted: true, degradation };
  }

  /**
   * Structural payload validation (2a pattern, `assertValidInput`). The project has NO global
   * ValidationPipe and no class-validator — payload validation is a handler concern here, so a
   * malformed body (including a null/undefined body) must surface as 400, never a downstream
   * TypeError-turned-500.
   */
  private assertValidInput(input: ComputeStudyRequest): void {
    const isPlainObject = input !== null && typeof input === 'object' && !Array.isArray(input);

    if (!isPlainObject) {
      throw new BadRequestException({
        message: 'payload must be an object with at least a ticker',
        translation: 'gapFinder.error.engineInvalidPayload',
      });
    }

    if (typeof input.ticker !== 'string' || input.ticker.trim().length === 0) {
      throw new BadRequestException({
        message: 'ticker must be a non-empty string',
        translation: 'gapFinder.error.engineTickerRequired',
      });
    }

    if (input.asOfDate !== undefined && typeof input.asOfDate !== 'string') {
      throw new BadRequestException({
        message: 'asOfDate must be an ISO date string (yyyy-MM-dd)',
        translation: 'gapFinder.error.engineInvalidPayload',
      });
    }

    if (input.force !== undefined && typeof input.force !== 'boolean') {
      throw new BadRequestException({
        message: 'force must be a boolean',
        translation: 'gapFinder.error.engineInvalidPayload',
      });
    }

    if (input.marketSnapshot !== undefined) {
      const snapshot = input.marketSnapshot;
      const isValidSnapshot =
        snapshot !== null &&
        typeof snapshot === 'object' &&
        typeof snapshot.price === 'number' &&
        (snapshot.marketCap === undefined || typeof snapshot.marketCap === 'number') &&
        (snapshot.netDebt === undefined || typeof snapshot.netDebt === 'number');

      if (!isValidSnapshot) {
        throw new BadRequestException({
          message: 'marketSnapshot must be an object with a numeric price',
          translation: 'gapFinder.error.engineInvalidPayload',
        });
      }
    }

    // add-gap-finder-historical-price, design D5: the old hard "asOfDate requires marketSnapshot"
    // 400 at this transport boundary is REMOVED — a persisted `historical-price` row is now a
    // valid way to price the target, so rejecting here before the assembler even runs would
    // reintroduce Fase 3's D2 rule this change explicitly relaxes. The assembler still throws
    // `MissingMarketSnapshotError` (mapped to 400 in `mapAssemblyError` below) for the one case
    // that remains invalid: no override AND no resolvable historical price for the target.
  }

  private mapAssemblyError(error: unknown, ticker: string): Error {
    if (error instanceof CompanyNotIngestedError) {
      return new NotFoundException({
        message: `Company "${ticker}" is not ingested — run gap-finder ingestion for it first`,
        translation: 'gapFinder.error.engineCompanyNotIngested',
        placeholders: { ticker },
      });
    }

    if (error instanceof MissingMarketSnapshotError) {
      return new BadRequestException({
        message: error.message,
        translation: 'gapFinder.error.engineMissingMarketSnapshot',
      });
    }

    if (error instanceof MarketSnapshotUnavailableError) {
      return new ServiceUnavailableException({
        message: error.message,
        translation: 'gapFinder.error.engineMarketSnapshotUnavailable',
        placeholders: { ticker },
      });
    }

    return error instanceof Error ? error : new Error(String(error));
  }

  private buildStudyPayload(
    companyId: string,
    engineInput: EngineInput,
    result: EngineResult,
    degradation: EngineAssemblyDegradation,
  ): GapFinderCreateStudyInput {
    const price = engineInput.target.marketSnapshot.price;
    const marketCap = engineInput.target.marketSnapshot.marketCap ?? null;
    const latestFinancials = this.latestOf(
      engineInput.target.annualFinancials,
      (point) => point.fiscalYear,
    );
    const netDebt = latestFinancials?.netDebt ?? engineInput.target.marketSnapshot.netDebt ?? null;
    const enterpriseValue = marketCap !== null && netDebt !== null ? marketCap + netDebt : null;

    const evEbitda = this.round(
      this.multipleValue(result.gapBreakdown, 'evEbitda', 'companyValue'),
      4,
    );
    const peFwd = this.round(this.multipleValue(result.gapBreakdown, 'peFwd', 'companyValue'), 4);
    const pFcf = this.round(this.multipleValue(result.gapBreakdown, 'pFcf', 'companyValue'), 4);
    const evSales = this.round(
      this.multipleValue(result.gapBreakdown, 'evSales', 'companyValue'),
      4,
    );
    const peerMedianPeFwd = this.round(
      this.multipleValue(result.gapBreakdown, 'peFwd', 'peerMedianValue'),
      4,
    );
    const peerMedianEvEbitda = this.round(
      this.multipleValue(result.gapBreakdown, 'evEbitda', 'peerMedianValue'),
      4,
    );

    const latestRelativeDebt = this.latestOf(result.relativeDebt, (row) => row.fiscalYear);
    const netDebtEbitda = this.round(latestRelativeDebt?.companyNetDebtToEbitda ?? null, 4);
    const peerMedianNetDebtEbitda = this.round(
      latestRelativeDebt?.peerMedianNetDebtToEbitda ?? null,
      4,
    );

    const fairValueBear = this.round(result.fairValueRange?.bear ?? null, 4);
    const fairValueBase = this.round(result.fairValueRange?.base ?? null, 4);
    const fairValueHigh = this.round(result.fairValueRange?.bull ?? null, 4);
    const upsideBasePct = this.round(
      fairValueBase !== null ? ((fairValueBase - price) / price) * 100 : null,
      4,
    );

    return {
      id: randomUUID(),
      companyId,
      // studyDate is set HERE, at persistence time — the pure engine never learns what day it is.
      studyDate: new Date().toISOString().slice(0, 10),
      price: this.round(price, 4)!,
      marketCap: this.round(marketCap, 2),
      enterpriseValue: this.round(enterpriseValue, 2),
      peTtm: null,
      peFwd,
      evEbitda,
      evSales,
      pFcf,
      peg: null,
      fcfYield: null,
      netDebtEbitda,
      debtEquity: null,
      interestCoverage: null,
      peerMedianPeFwd,
      peerMedianEvEbitda,
      peerMedianNetDebtEbitda,
      // No sector/market absolute reference source exists in Fase 3 (design non-goal) — always
      // null, and `fullReport.absolute_context.warning` flags this honestly (FR-18).
      sectorAvgPe: null,
      marketAvgPe: null,
      marketSentimentPct: null,
      sectorSentimentPct: null,
      assetSentimentPct: null,
      sentimentContext: null,
      compositeScore: this.round(result.compositeScore, 4)!,
      // `Verdict` (domain) is a union of the exact same 5 key literals as the generated
      // `GapFinderStudyVerdictEnum` (verdict.model.ts mirrors study.aurora.yaml's enum) — indexing
      // the enum by that literal is a real lookup, not a cast.
      verdict: GapFinderStudyVerdictEnum[result.verdict],
      fairValueLow: fairValueBear,
      fairValueBase,
      fairValueHigh,
      upsideBasePct,
      thesisSummary: null,
      sectorOutlook: null,
      fullReport: this.buildFullReport(engineInput, result, degradation),
    };
  }

  /**
   * `fullReport` JSONB per `plantilla-informe-estudio.md` — quantitative sections only
   * (narrative/AI sections stay null until later phases). `appendix.engine_version` is the ONLY
   * place `engineVersion` is persisted (the `study` table has no dedicated column for it).
   */
  private buildFullReport(
    engineInput: EngineInput,
    result: EngineResult,
    degradation: EngineAssemblyDegradation,
  ): Record<string, unknown> {
    const latestFinancials = this.latestOf(
      engineInput.target.annualFinancials,
      (point) => point.fiscalYear,
    );
    const latestVintage = this.latestOf(
      engineInput.target.estimateVintages,
      (vintage) => vintage.estimateDate,
    );

    return {
      version: '2.0',
      header: {
        ticker: engineInput.target.ticker,
        verdict: result.verdict,
        composite_score: result.compositeScore,
        fair_value: {
          bear: result.fairValueRange?.bear ?? null,
          base: result.fairValueRange?.base ?? null,
          bull: result.fairValueRange?.bull ?? null,
        },
        price: engineInput.target.marketSnapshot.price,
      },
      gap_breakdown: result.gapBreakdown.multiples.map((detail) => ({
        multiple: detail.multiple,
        company: detail.companyValue,
        peer_median: detail.peerMedianValue,
        raw_gap: detail.rawGap,
        growth_adj: detail.growthAdjustedGap,
        adj_gap: detail.growthAdjustedGap,
        weight: detail.effectiveWeight,
        computable: detail.computable,
      })),
      absolute_context: {
        sector_multiple_vs_history: null,
        market_pe: null,
        // FR-18: no absolute reference source exists in Fase 3 — flagged, never a silent null.
        warning: 'No sector/market absolute reference source configured yet (Fase 3 limitation).',
      },
      fundamentals_10y: { series: engineInput.target.annualFinancials },
      peers: {
        hash: engineInput.peerGroupHash,
        members: engineInput.peers.map((peer) => peer.ticker),
        // FR-18: peers the assembler could not obtain a snapshot for (asOf mode: all; live mode:
        // profile failures) — honest, never hardcoded [].
        rejected: degradation.peersWithoutSnapshot,
      },
      debt: { series: result.relativeDebt },
      growth: {},
      market_share_5y: result.marketShare,
      estimates_track_record: result.trackRecord,
      sentiment: null,
      sector_thesis: null,
      external_thesis: null,
      delta_vs_previous: result.delta,
      narrative_md: null,
      appendix: {
        engine_version: result.engineVersion,
        latest_fiscal_year_used: latestFinancials?.fiscalYear ?? null,
        latest_vintage_date_used: latestVintage?.estimateDate ?? null,
        generated_at: new Date().toISOString(),
        // FR-18: same honest-degradation flags the API contract carries, persisted for anyone
        // reading the study's fullReport JSONB directly (e.g. later report/audit tooling).
        degradation: {
          nullFilingDateExcludedCount: degradation.nullFilingDateExcludedCount,
          peersWithoutSnapshot: degradation.peersWithoutSnapshot,
        },
      },
    };
  }

  /**
   * find-or-create keyed by (companyId, peerGroupHash, fiscalYear, engineVersion). `engineVersion`
   * is part of the comparability key alongside `peerGroupHash` (BR-GAPFINDER-010/011): a bump of
   * ENGINE_VERSION (e.g. the FX-normalization fix) must always write a fresh row instead of being
   * skipped as "already existing" — otherwise the cache keeps serving stale pre-fix values forever.
   * Rows from older engine versions are never overwritten or deleted; they survive as versioned
   * history.
   */
  private async persistMarketShare(
    companyId: string,
    peerGroupHash: string,
    engineVersion: string,
    marketShareYears: MarketShareYear[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    for (const year of marketShareYears) {
      const existing = await this.getMarketSharesHandler.main(
        {
          where: {
            companyId: { eq: companyId },
            peerGroupHash: { eq: peerGroupHash },
            fiscalYear: { eq: year.fiscalYear },
            engineVersion: { eq: engineVersion },
          },
        },
        undefined,
        handlerMeta,
      );

      if (existing.length > 0) {
        continue;
      }

      const payload: GapFinderCreateMarketShareInput = {
        id: randomUUID(),
        companyId,
        peerGroupHash,
        fiscalYear: year.fiscalYear,
        engineVersion,
        revenueSharePct: this.round(year.revenueSharePct, 4),
      };

      await this.createMarketShareHandler.main(payload, handlerMeta);
    }
  }

  private latestOf<T, K extends number | string>(items: T[], keyOf: (item: T) => K): T | null {
    if (items.length === 0) {
      return null;
    }

    return items.reduce((latest, current) => (keyOf(current) > keyOf(latest) ? current : latest));
  }

  private multipleValue(
    gapBreakdown: GapBreakdown,
    multiple: string,
    field: 'companyValue' | 'peerMedianValue',
  ): number | null {
    const detail = gapBreakdown.multiples.find((entry) => entry.multiple === multiple);
    return detail ? detail[field] : null;
  }

  /**
   * Rounds to `decimals` places before persistence. The `FieldSchema` decimal type handler
   * validates TOTAL significant digits (integer + decimal) against the column's declared
   * precision from the RAW `value.toString()` — an unrounded JS float artifact (e.g.
   * `100 / 3 === 33.333333333333336`) fails with "exceeds precision" even though the true
   * value fits comfortably once rounded. Calculators return native floats (design D4); rounding
   * to the schema's scale is this flow's responsibility at the persistence boundary.
   */
  private round(value: number | null | undefined, decimals: number): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
  }
}
