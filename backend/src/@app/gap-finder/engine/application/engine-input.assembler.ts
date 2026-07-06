import {
  GapFinderAnalystEstimate,
  GapFinderAnnualFinancial,
  GapFinderCompany,
  GapFinderPeerGroup,
  GapFinderStudy,
} from '@api/graphql';
import { GapFinderGetAnalystEstimatesHandler } from '@app/gap-finder/analyst-estimate';
import { GapFinderGetAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { GapFinderFindCompanyHandler, GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import {
  GAP_FINDER_PROFILE_PROVIDER,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AnnualFinancialsPoint,
  CompanyFinancialsInput,
  EngineInput,
  EstimateVintagePoint,
  MarketSnapshot,
  StudyDeltaSnapshot,
} from '../domain/models';
import { gapFinderComputePeerGroupHash } from '../shared';
import {
  AssembleEngineInputRequest,
  EngineAssembly,
  EngineAssemblyDegradation,
} from './engine-assembly.types';
import {
  CompanyNotIngestedError,
  MarketSnapshotUnavailableError,
  MissingMarketSnapshotError,
} from './engine.errors';

const DEFAULT_COMPARISON_CURRENCY = 'USD';

/**
 * Assembles `EngineInput` from the persisted BC data + `ProfileProvider` (design D1-D2, block 6).
 * The ONLY piece of the engine flow that performs I/O — the pure core (block 1-5) never reaches
 * for data on its own. Owns the entire `asOfDate` semantics: knowledge-date filtering of
 * financials/vintages, and the live-vs-caller-provided market snapshot split. Fase 2b: also owns
 * the point-in-time FX lookup (design D2-D3) — each annual point is threaded with its raw
 * `currency` and the `fxRate` to `COMPARISON_CURRENCY` resolved at that point's fiscal close.
 * add-gap-finder-historical-price (Fase 3b-i, design D4-D6): in `asOf` mode, the market snapshot
 * (price + marketCap) for BOTH target and peers is resolved point-in-time from the persisted
 * `historical-price` aggregate (`priceDate ≤ asOfDate` most recent) instead of a caller-mandatory
 * snapshot / a hard-coded price-0 sentinel — same lookup discipline as `resolveFxRate`.
 */
@Injectable()
export class EngineInputAssembler {
  constructor(
    private readonly findCompanyHandler: GapFinderFindCompanyHandler,
    private readonly getCompaniesHandler: GapFinderGetCompaniesHandler,
    private readonly getAnnualFinancialsHandler: GapFinderGetAnnualFinancialsHandler,
    private readonly getAnalystEstimatesHandler: GapFinderGetAnalystEstimatesHandler,
    private readonly getPeerGroupsHandler: GapFinderGetPeerGroupsHandler,
    private readonly getStudiesHandler: GapFinderGetStudiesHandler,
    private readonly getFxRatesHandler: GapFinderGetFxRatesHandler,
    private readonly getHistoricalPricesHandler: GapFinderGetHistoricalPricesHandler,
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
    private readonly configService: ConfigService,
  ) {}

  async assemble(request: AssembleEngineInputRequest): Promise<EngineAssembly> {
    const asOfDate = request.asOfDate;

    const comparisonCurrency = this.configService
      .get<string>('COMPARISON_CURRENCY', DEFAULT_COMPARISON_CURRENCY)
      .toUpperCase();

    const ticker = request.ticker.trim().toUpperCase();
    const company = await this.findCompany(ticker);
    const companyId = company.id;

    const activePeerCompanyIds = await this.findActivePeerCompanyIds(companyId);
    const peerCompanies = await this.findCompaniesByIds(activePeerCompanyIds);
    const peerGroupHash = gapFinderComputePeerGroupHash(peerCompanies.map((peer) => peer.ticker));

    const allCompanyIds = [companyId, ...peerCompanies.map((peer) => peer.id)];
    const allFinancials = await this.getAnnualFinancialsHandler.main(
      { where: { companyId: { in: allCompanyIds } } },
      undefined,
      undefined,
    );
    const allEstimates = await this.getAnalystEstimatesHandler.main(
      { where: { companyId: { in: allCompanyIds } } },
      undefined,
      undefined,
    );

    const degradation: EngineAssemblyDegradation = {
      nullFilingDateExcludedCount: 0,
      peersWithoutSnapshot: [],
      pointsWithoutFxRate: [],
    };

    const target: CompanyFinancialsInput = {
      ticker,
      marketSnapshot: await this.resolveTargetSnapshot(
        ticker,
        companyId,
        asOfDate,
        request.marketSnapshot,
      ),
      annualFinancials: await this.buildFinancials(
        allFinancials,
        company,
        asOfDate,
        comparisonCurrency,
        degradation,
      ),
      estimateVintages: this.buildEstimates(allEstimates, companyId, asOfDate),
      currency: (company.reportingCurrency ?? comparisonCurrency).toUpperCase(),
    };

    const peers: CompanyFinancialsInput[] = [];
    for (const peerCompany of peerCompanies) {
      peers.push({
        ticker: peerCompany.ticker,
        marketSnapshot: await this.resolvePeerSnapshot(
          peerCompany.id,
          peerCompany.ticker,
          asOfDate,
          degradation,
        ),
        annualFinancials: await this.buildFinancials(
          allFinancials,
          peerCompany,
          asOfDate,
          comparisonCurrency,
          degradation,
        ),
        estimateVintages: this.buildEstimates(allEstimates, peerCompany.id, asOfDate),
        currency: (peerCompany.reportingCurrency ?? comparisonCurrency).toUpperCase(),
      });
    }

    const newestStudy = await this.findPreviousStudy(companyId, asOfDate);

    const engineInput: EngineInput = {
      target,
      peers,
      peerGroupHash,
      previousStudy: newestStudy ? this.mapPreviousStudy(newestStudy) : null,
    };

    return {
      engineInput,
      companyId,
      previousStudyId: newestStudy ? newestStudy.id : null,
      degradation,
    };
  }

  private async findCompany(ticker: string): Promise<GapFinderCompany> {
    try {
      return await this.findCompanyHandler.main(
        { where: { ticker: { eq: ticker } } },
        undefined,
        undefined,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new CompanyNotIngestedError(ticker);
      }
      throw error;
    }
  }

  private async findActivePeerCompanyIds(companyId: string): Promise<string[]> {
    const peerGroups: GapFinderPeerGroup[] = await this.getPeerGroupsHandler.main(
      { where: { companyId: { eq: companyId }, isActive: { eq: true } } },
      undefined,
      undefined,
    );

    return peerGroups.map((peerGroup) => peerGroup.peerCompanyId);
  }

  private async findCompaniesByIds(companyIds: string[]): Promise<GapFinderCompany[]> {
    if (companyIds.length === 0) {
      return [];
    }

    return await this.getCompaniesHandler.main(
      { where: { id: { in: companyIds } } },
      undefined,
      undefined,
    );
  }

  private async findPreviousStudy(
    companyId: string,
    asOfDate: string | undefined,
  ): Promise<GapFinderStudy | null> {
    const where = asOfDate
      ? { companyId: { eq: companyId }, studyDate: { lte: asOfDate } }
      : { companyId: { eq: companyId } };

    const studies = await this.getStudiesHandler.main(
      { where } satisfies QueryStatement,
      undefined,
      undefined,
    );

    if (studies.length === 0) {
      return null;
    }

    return studies.reduce((newest, current) =>
      current.studyDate > newest.studyDate ? current : newest,
    );
  }

  private mapPreviousStudy(study: GapFinderStudy): StudyDeltaSnapshot {
    const fullReport = (study.fullReport ?? {}) as {
      peers?: { hash?: string };
      appendix?: {
        latest_fiscal_year_used?: number | null;
        latest_vintage_date_used?: string | null;
      };
    };

    return {
      studyDate: study.studyDate,
      price: this.toNumber(study.price) ?? 0,
      compositeScore: this.toNumber(study.compositeScore) ?? 0,
      verdict: study.verdict,
      upsideBasePct: this.toNumber(study.upsideBasePct) ?? null,
      peerGroupHash: fullReport.peers?.hash ?? '',
      latestFiscalYearUsed: fullReport.appendix?.latest_fiscal_year_used ?? null,
      latestVintageDateUsed: fullReport.appendix?.latest_vintage_date_used ?? null,
    };
  }

  /**
   * design D5 (add-gap-finder-historical-price, relaxes Fase 3's D2): in `asOf` mode the
   * caller-provided `marketSnapshot` is now an OPTIONAL OVERRIDE — checked FIRST (short-circuits
   * the historical lookup entirely when present, e.g. "what if the price had been X"). Absent an
   * override, the target resolves from the point-in-time `historical-price` row. A target with
   * NEITHER an override NOR a resolvable historical price cannot be priced at all — that is the
   * one case `MissingMarketSnapshotError` is still thrown for (message reflects the new cause).
   */
  private async resolveTargetSnapshot(
    ticker: string,
    companyId: string,
    asOfDate: string | undefined,
    callerSnapshot: MarketSnapshot | undefined,
  ): Promise<MarketSnapshot> {
    if (asOfDate) {
      if (callerSnapshot) {
        return callerSnapshot;
      }

      const historical = await this.resolveHistoricalSnapshot(companyId, asOfDate);

      if (historical) {
        return historical;
      }

      throw new MissingMarketSnapshotError(asOfDate);
    }

    try {
      const profile = await this.profileProvider.getProfile({ ticker });

      if (profile.price === undefined || profile.price === null) {
        throw new MarketSnapshotUnavailableError(ticker);
      }

      return { price: profile.price, marketCap: profile.marketCap };
    } catch (error) {
      if (error instanceof MarketSnapshotUnavailableError) {
        throw error;
      }
      throw new MarketSnapshotUnavailableError(ticker);
    }
  }

  /**
   * design D5/D6 (add-gap-finder-historical-price): a peer resolves from the point-in-time
   * `historical-price` row when one exists; absent one, it degrades HONESTLY — annotated in
   * `peersWithoutSnapshot`, never a fabricated price. The `{ price: 0 }` sentinel is preserved
   * (core `MarketSnapshot` contract untouched, design D6) but is now the EXCEPTION, not — as in
   * Fase 3 — the rule for every peer.
   */
  private async resolvePeerSnapshot(
    peerCompanyId: string,
    peerTicker: string,
    asOfDate: string | undefined,
    degradation: EngineAssemblyDegradation,
  ): Promise<MarketSnapshot> {
    if (asOfDate) {
      const historical = await this.resolveHistoricalSnapshot(peerCompanyId, asOfDate);

      if (historical) {
        return historical;
      }

      degradation.peersWithoutSnapshot.push(peerTicker);
      return { price: 0 };
    }

    try {
      const profile = await this.profileProvider.getProfile({ ticker: peerTicker });
      return { price: profile.price ?? 0, marketCap: profile.marketCap };
    } catch {
      degradation.peersWithoutSnapshot.push(peerTicker);
      return { price: 0 };
    }
  }

  /**
   * Point-in-time market snapshot lookup (design D4 of add-gap-finder-historical-price): the
   * `historical-price` row whose `priceDate` is the MOST RECENT on or before `asOfDate`, for
   * `companyId` — same pattern as `resolveFxRate` (a database read INSIDE the assembler, never a
   * call to `HistoricalPriceProvider`; the port is sourcing-only, consumed by the ingestion
   * backfill). No row → `undefined`, never a fabricated snapshot (D6/FR-18); the caller decides
   * how to react (throw for the target, annotate for a peer).
   */
  private async resolveHistoricalSnapshot(
    companyId: string,
    asOfDate: string,
  ): Promise<MarketSnapshot | undefined> {
    const rows = await this.getHistoricalPricesHandler.main(
      {
        where: { companyId: { eq: companyId }, priceDate: { lte: asOfDate } },
        order: [{ field: 'priceDate', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      undefined,
    );

    const [latest] = rows;

    if (!latest) {
      return undefined;
    }

    return {
      price: this.toNumber(latest.close) ?? 0,
      marketCap: this.toNumber(latest.marketCap),
    };
  }

  private async buildFinancials(
    rows: GapFinderAnnualFinancial[],
    company: GapFinderCompany,
    asOfDate: string | undefined,
    comparisonCurrency: string,
    degradation: EngineAssemblyDegradation,
  ): Promise<AnnualFinancialsPoint[]> {
    const companyRows = rows.filter((row) => row.companyId === company.id);
    // D10 (amendment): company.reportingCurrency is FMP's profile.currency — for ADRs (foreign
    // companies cross-listed on NYSE/NASDAQ, e.g. SONY/TSM) that is the quote/trading currency,
    // NOT the currency the company actually reports its financials in. Fallback ONLY: used when a
    // row predates this amendment and never captured its own reportedCurrency.
    const companyCurrencyFallback = (company.reportingCurrency ?? comparisonCurrency).toUpperCase();

    const knowledgeFiltered = companyRows.filter((row) => {
      if (!asOfDate) {
        return true;
      }

      if (row.filingDate === null || row.filingDate === undefined) {
        degradation.nullFilingDateExcludedCount += 1;
        return false;
      }

      return this.toDateOnly(row.filingDate) <= asOfDate;
    });

    const points: AnnualFinancialsPoint[] = [];

    for (const row of knowledgeFiltered) {
      // The AUTHORITATIVE currency is per-statement (`reportedCurrency`, from FMP's
      // income-statement) — the company-level value is only a fallback for older rows.
      const currency = (row.reportedCurrency ?? companyCurrencyFallback).toUpperCase();

      const fxRate = await this.resolveFxRate(
        currency,
        comparisonCurrency,
        row.fiscalPeriodEnd,
        asOfDate,
      );

      if (fxRate === undefined && currency !== comparisonCurrency) {
        degradation.pointsWithoutFxRate.push({
          ticker: company.ticker,
          fiscalYear: row.fiscalYear,
        });
      }

      points.push({
        fiscalYear: row.fiscalYear,
        filingDate: row.filingDate ?? null,
        revenue: this.toNumber(row.revenue),
        ebitda: this.toNumber(row.ebitda),
        ebit: this.toNumber(row.ebit),
        netIncome: this.toNumber(row.netIncome),
        fcf: this.toNumber(row.fcf),
        netDebt: this.toNumber(row.netDebt),
        sharesOutstanding: this.toNumber(row.sharesOutstanding),
        roic: this.toNumber(row.roic),
        currency,
        fxRate,
      });
    }

    return points.sort((a, b) => a.fiscalYear - b.fiscalYear);
  }

  /**
   * Point-in-time FX lookup (design D3): the rate is the `fx-rate` row whose `rateDate` is the
   * MOST RECENT on or before the point's `fiscalPeriodEnd` — composed with `asOfDate` in
   * backtesting mode (`rateDate ≤ min(fiscalPeriodEnd, asOfDate)`, never a future-published
   * rate). Same-currency short-circuits to `1` with ZERO database round-trips (the common case —
   * most companies report in `COMPARISON_CURRENCY` already). No coverage → `undefined`, NEVER a
   * fabricated rate (D5/FR-18); the caller (`buildFinancials`) annotates the degradation.
   */
  private async resolveFxRate(
    currency: string,
    comparisonCurrency: string,
    fiscalPeriodEnd: string | null | undefined,
    asOfDate: string | undefined,
  ): Promise<number | undefined> {
    if (currency === comparisonCurrency) {
      return 1;
    }

    if (!fiscalPeriodEnd) {
      return undefined; // No anchor date — nothing to look up, nothing to fabricate.
    }

    const fiscalPeriodEndDate = this.toDateOnly(fiscalPeriodEnd);
    const cutoff = asOfDate && asOfDate < fiscalPeriodEndDate ? asOfDate : fiscalPeriodEndDate;

    const rows = await this.getFxRatesHandler.main(
      {
        where: {
          baseCurrency: { eq: currency },
          quoteCurrency: { eq: comparisonCurrency },
          rateDate: { lte: cutoff },
        },
        order: [{ field: 'rateDate', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      undefined,
    );

    const [latest] = rows;

    return latest ? this.toNumber(latest.rate) : undefined;
  }

  private buildEstimates(
    rows: GapFinderAnalystEstimate[],
    companyId: string,
    asOfDate: string | undefined,
  ): EstimateVintagePoint[] {
    const companyRows = rows.filter((row) => row.companyId === companyId);

    // Mirrors buildFinancials' null-filingDate branch: a null estimateDate makes the knowledge
    // date unknowable, so the vintage is silently excluded instead of throwing a 500 from
    // `toDateOnly(null)`. Unlike buildFinancials this exclusion is NOT surfaced in `degradation`
    // (no estimateVintagesExcludedCount): `estimateDate` is `.notNull()` at the DB level today, so
    // the branch is purely defensive and cannot fire in practice — the assembler must never trust a
    // runtime shape it cannot verify. If estimates ever become nullable, thread `degradation` in here.
    const knowledgeFiltered = companyRows.filter((row) => {
      if (!asOfDate) {
        return true;
      }

      if (row.estimateDate === null || row.estimateDate === undefined) {
        return false;
      }

      return this.toDateOnly(row.estimateDate) <= asOfDate;
    });

    return knowledgeFiltered
      .map((row) => ({
        targetFiscalYear: row.targetFiscalYear,
        estimateDate: row.estimateDate,
        epsEstimate: this.toNumber(row.epsEstimate),
        revenueEstimate: this.toNumber(row.revenueEstimate),
      }))
      .sort((a, b) => a.targetFiscalYear - b.targetFiscalYear);
  }

  /** Drizzle numeric columns arrive as STRINGS over the wire — coerce to a native number. */
  private toNumber(value: number | string | null | undefined): number | undefined {
    if (value === null || value === undefined) {
      return undefined;
    }

    return Number(value);
  }

  /** Both `filingDate`/`estimateDate` (ISO datetime) and `asOfDate` (yyyy-MM-dd) compare as dates. */
  private toDateOnly(isoDateTime: string): string {
    return isoDateTime.slice(0, 10);
  }
}
