import {
  GapFinderAnnualFinancial,
  GapFinderCompany,
  GapFinderCreateFxRateInput,
  GapFinderCreateHistoricalPriceInput,
  GapFinderPeerGroupSourceEnum,
} from '@api/graphql';
import { GapFinderCreateAnalystEstimateHandler } from '@app/gap-finder/analyst-estimate';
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
  AssetId,
  buildAssetId,
  CanonicalAnnualFinancials,
  CanonicalEstimateVintage,
} from '@app/gap-finder/sources/domain';
import {
  EstimatesProvider,
  FundamentalsProvider,
  FxRateProvider,
  GAP_FINDER_ESTIMATES_PROVIDER,
  GAP_FINDER_FUNDAMENTALS_PROVIDER,
  GAP_FINDER_FX_RATE_PROVIDER,
  GAP_FINDER_HISTORICAL_PRICE_PROVIDER,
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
  HistoricalPriceProvider,
  PeersProvider,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IdentityResolver } from './identity-resolver.service';
import {
  COMPANY_INGESTION_STATUS,
  CompanyIngestionResult,
  FxDegradedPair,
  FxResolutionSummary,
  HistoricalPriceIngestionResult,
  IngestionSummary,
  IngestTickerInput,
} from './ingestion-response.types';
import { findQuarantineViolations } from './quarantine-rules';

/** 7-day cache TTL — value from the PRD pipeline; a service constant on purpose (design D5). */
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ANNUAL_YEARS = 10;
const DEFAULT_COMPARISON_CURRENCY = 'USD';
/** `fx-rate.rate` is `decimal(18,8)` — round before persisting (the schema rejects raw floats). */
const FX_RATE_SCALE = 8;
/** `historical-price.close` is `decimal(12,4)` — round before persisting, same reasoning as `FX_RATE_SCALE`. */
const HISTORICAL_PRICE_CLOSE_SCALE = 4;
/** `historical-price.marketCap` is `decimal(18,2)` — round before persisting; null/undefined pass through. */
const HISTORICAL_PRICE_MARKET_CAP_SCALE = 2;

/**
 * End-to-end ticker ingestion (design D5): identity G1 → 10y financials (idempotent upsert)
 * → append-only estimate vintages (ADR-004) → seed peer group, then the same pipeline per
 * peer. Each company is its own atomic unit — no global transaction; a failing PEER degrades
 * the summary and the run continues (FR-18), a failing TARGET propagates. After the whole
 * group (target + peers) is ingested, a SEPARATE group-level step resolves and persists the
 * FX rates the group's currencies need against `COMPARISON_CURRENCY` (design D8, Option B).
 *
 * `ingestHistoricalPriceSeries` (add-gap-finder-historical-price, design D10) is a SEPARATE
 * DIRECTED BACKFILL, not wired into `ingestTicker`'s automatic group flow: historical prices
 * need a different refresh cadence (a wide date range, occasionally) than fundamentals (a
 * rolling 7-day freshness window per company) — folding it into `ingestTicker` would force one
 * cadence onto the other. The live study flow (this class's `ingestTicker`) is untouched.
 */
@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
    @Inject(GAP_FINDER_FUNDAMENTALS_PROVIDER)
    private readonly fundamentalsProvider: FundamentalsProvider,
    @Inject(GAP_FINDER_ESTIMATES_PROVIDER)
    private readonly estimatesProvider: EstimatesProvider,
    @Inject(GAP_FINDER_PEERS_PROVIDER)
    private readonly peersProvider: PeersProvider,
    @Inject(GAP_FINDER_FX_RATE_PROVIDER)
    private readonly fxRateProvider: FxRateProvider,
    @Inject(GAP_FINDER_HISTORICAL_PRICE_PROVIDER)
    private readonly historicalPriceProvider: HistoricalPriceProvider,
    private readonly identityResolver: IdentityResolver,
    private readonly getAnnualFinancialsHandler: GapFinderGetAnnualFinancialsHandler,
    private readonly createAnnualFinancialHandler: GapFinderCreateAnnualFinancialHandler,
    private readonly updateAnnualFinancialByIdHandler: GapFinderUpdateAnnualFinancialByIdHandler,
    private readonly createAnalystEstimateHandler: GapFinderCreateAnalystEstimateHandler,
    private readonly getPeerGroupsHandler: GapFinderGetPeerGroupsHandler,
    private readonly createPeerGroupHandler: GapFinderCreatePeerGroupHandler,
    private readonly createIngestionQuarantineHandler: GapFinderCreateIngestionQuarantineHandler,
    private readonly getFxRatesHandler: GapFinderGetFxRatesHandler,
    private readonly createFxRatesHandler: GapFinderCreateFxRatesHandler,
    private readonly getHistoricalPricesHandler: GapFinderGetHistoricalPricesHandler,
    private readonly createHistoricalPricesHandler: GapFinderCreateHistoricalPricesHandler,
    private readonly configService: ConfigService,
  ) {}

  async ingestTicker(
    input: IngestTickerInput,
    handlerMeta?: HandlerMeta,
  ): Promise<IngestionSummary> {
    const targetAssetId = buildAssetId({ ticker: input.ticker });
    const force = input.force ?? false;

    // Target failure propagates: without a target there is no meaningful summary.
    const { company: targetCompany, result: targetResult } = await this.ingestCompany(
      targetAssetId,
      force,
      handlerMeta,
    );

    // F7: a cached target skips the peers fetch — its peer_group links (and the peers' own
    // data) already exist from the ingestion that populated the cache. `force` re-walks the
    // full list. EXCEPTION (G3): explicit peerOverrides are a user instruction and must be
    // honored even on a cached target — the peer resolution runs so manual adds ingest and
    // link (MANUAL) and removes apply to this run's walk.
    const targetIsCached = targetResult.status === COMPANY_INGESTION_STATUS.CACHED;
    const hasPeerOverrides =
      (input.peerOverrides?.add?.length ?? 0) > 0 || (input.peerOverrides?.remove?.length ?? 0) > 0;
    const skipPeers = targetIsCached && !hasPeerOverrides;
    const peerAssetIds = skipPeers ? [] : await this.resolvePeerList(targetAssetId, input);
    const peerResults: CompanyIngestionResult[] = [];
    // Group-level FX resolution (D8) needs every company that ended up with data in the BD —
    // target + every NON-degraded peer, cached or freshly ingested alike.
    const groupCompanies: GapFinderCompany[] = [targetCompany];

    for (const { assetId: peerAssetId, source: peerSource } of peerAssetIds) {
      try {
        const { company: peerCompany, result: peerResult } = await this.ingestCompany(
          peerAssetId,
          force,
          handlerMeta,
        );
        await this.persistPeerLink(targetCompany, peerCompany, peerSource, handlerMeta);
        peerResults.push(peerResult);
        groupCompanies.push(peerCompany);
      } catch (error) {
        // FR-18: a degraded peer group is a result, not a failure.
        const reason = `${(error as Error).name}: ${(error as Error).message}`;
        this.logger.warn(`Peer "${peerAssetId.ticker}" degraded — ${reason}`);
        peerResults.push({
          ticker: peerAssetId.ticker,
          status: COMPANY_INGESTION_STATUS.DEGRADED,
          ingestedYears: 0,
          estimateRows: 0,
          quarantinedRows: 0,
          quarantineEntries: 0,
          degradedReason: reason,
        });
      }
    }

    const fxSummary = await this.resolveGroupFxRates(groupCompanies, handlerMeta);

    return this.buildSummary(targetResult, peerResults, fxSummary);
  }

  /**
   * One company = one ingestion unit, structured READS-THEN-WRITES (G1): ALL source I/O
   * (fundamentals + estimates — the fragile HTTP part) completes BEFORE the first write, so
   * a mid-company source failure persists NOTHING and partial ingestions cannot exist by
   * construction. A company whose source legitimately has no estimates (micro-caps without
   * analyst coverage) ingests with zero vintages and is a COMPLETE ingestion — the cache
   * gate is financial freshness alone.
   */
  private async ingestCompany(
    assetId: AssetId,
    force: boolean,
    handlerMeta?: HandlerMeta,
  ): Promise<{ company: GapFinderCompany; result: CompanyIngestionResult }> {
    const company = await this.identityResolver.resolveCompany(
      assetId,
      () => this.profileProvider.getProfile(assetId),
      handlerMeta,
    );

    const existingRows = await this.getAnnualFinancialsHandler.main(
      { where: { companyId: { eq: company.id } } },
      undefined,
      handlerMeta,
    );

    if (!force && this.isFresh(existingRows)) {
      return {
        company,
        result: {
          ticker: assetId.ticker,
          status: COMPANY_INGESTION_STATUS.CACHED,
          ingestedYears: 0,
          estimateRows: 0,
          quarantinedRows: 0,
          quarantineEntries: 0,
        },
      };
    }

    // READ phase — every source call resolves before anything is persisted.
    const canonicalRows = await this.fundamentalsProvider.getAnnualFinancials(
      assetId,
      ANNUAL_YEARS,
    );
    const vintages = await this.estimatesProvider.getEstimates(assetId);

    // WRITE phase — quarantine entries, financials, vintages.
    const { cleanRows, excludedCount, entryCount } = await this.quarantineAndFilter(
      canonicalRows,
      handlerMeta,
    );
    await this.upsertFinancials(company, cleanRows, existingRows, handlerMeta);
    await this.insertVintages(company, vintages, handlerMeta);

    return {
      company,
      result: {
        ticker: assetId.ticker,
        status: COMPANY_INGESTION_STATUS.INGESTED,
        ingestedYears: cleanRows.length,
        estimateRows: vintages.length,
        quarantinedRows: excludedCount,
        quarantineEntries: entryCount,
      },
    };
  }

  /** 7-day cache gate on max(ingestedAt) of the company's persisted financials. */
  private isFresh(existingRows: Array<{ ingestedAt?: unknown }>): boolean {
    const timestamps = existingRows
      .map((row) => new Date(String(row.ingestedAt)).getTime())
      .filter((time) => Number.isFinite(time));

    if (timestamps.length === 0) {
      return false;
    }

    return Date.now() - Math.max(...timestamps) < CACHE_TTL_MS;
  }

  /**
   * G3 (cuarentena): every violation lands noisily in ingestionQuarantine (full payload,
   * rule). Only violations carrying `excludedFiscalYear` remove their row from the
   * analytical tables — informational series-level entries (NON_CONTIGUOUS_SERIES) exclude
   * nothing (F5). The two counts differ on purpose (G4a): `excludedCount` = rows kept out,
   * `entryCount` = quarantine table entries written.
   */
  private async quarantineAndFilter(
    rows: CanonicalAnnualFinancials[],
    handlerMeta?: HandlerMeta,
  ): Promise<{
    cleanRows: CanonicalAnnualFinancials[];
    excludedCount: number;
    entryCount: number;
  }> {
    const violations = findQuarantineViolations(rows);

    for (const violation of violations) {
      await this.createIngestionQuarantineHandler.main(
        {
          id: uuid(),
          source: violation.source,
          payload: violation.payload,
          ruleViolated: violation.ruleViolated,
          isResolved: false,
        },
        handlerMeta,
      );
    }

    const excludedYears = new Set(
      violations
        .filter((violation) => violation.excludedFiscalYear !== undefined)
        .map((violation) => violation.excludedFiscalYear),
    );
    const cleanRows = rows.filter((row) => !excludedYears.has(row.fiscalYear));

    return { cleanRows, excludedCount: excludedYears.size, entryCount: violations.length };
  }

  /** Idempotent on (companyId, fiscalYear): existing row → update by id; new year → insert. */
  private async upsertFinancials(
    company: GapFinderCompany,
    cleanRows: CanonicalAnnualFinancials[],
    existingRows: Array<{ id: string; fiscalYear: number }>,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const existingByYear = new Map(existingRows.map((row) => [row.fiscalYear, row.id]));
    const ingestedAt = new Date().toISOString();

    for (const row of cleanRows) {
      const fields = {
        companyId: company.id,
        fiscalYear: row.fiscalYear,
        revenue: row.revenue,
        ebitda: row.ebitda,
        ebit: row.ebit,
        netIncome: row.netIncome,
        fcf: row.fcf,
        totalDebt: row.totalDebt,
        netDebt: row.netDebt,
        cash: row.cash,
        equity: row.equity,
        sharesOutstanding: row.sharesOutstanding,
        grossMargin: row.grossMargin,
        ebitdaMargin: row.ebitdaMargin,
        netMargin: row.netMargin,
        roic: row.roic,
        roe: row.roe,
        filingDate: row.filingDate,
        fiscalPeriodEnd: row.fiscalPeriodEnd,
        reportedCurrency: row.reportedCurrency,
        source: row.source,
        ingestedAt,
      };

      const existingId = existingByYear.get(row.fiscalYear);

      if (existingId) {
        await this.updateAnnualFinancialByIdHandler.main(
          { id: existingId, ...fields },
          undefined,
          handlerMeta,
        );
      } else {
        await this.createAnnualFinancialHandler.main({ id: uuid(), ...fields }, handlerMeta);
      }
    }
  }

  /** ADR-004: vintages are append-only — ALWAYS a new insert, never an update. */
  private async insertVintages(
    company: GapFinderCompany,
    vintages: CanonicalEstimateVintage[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    for (const vintage of vintages) {
      await this.createAnalystEstimateHandler.main(
        {
          id: uuid(),
          companyId: company.id,
          targetFiscalYear: vintage.targetFiscalYear,
          estimateDate: vintage.estimateDate,
          revenueEstimate: vintage.revenueEstimate,
          epsEstimate: vintage.epsEstimate,
          revenueEstimateHigh: vintage.revenueEstimateHigh,
          revenueEstimateLow: vintage.revenueEstimateLow,
          analystCount: vintage.analystCount,
          source: vintage.source,
        },
        handlerMeta,
      );
    }
  }

  /** Source peers minus `remove` overrides, plus `add` overrides tagged MANUAL. */
  private async resolvePeerList(
    targetAssetId: AssetId,
    input: IngestTickerInput,
  ): Promise<Array<{ assetId: AssetId; source: GapFinderPeerGroupSourceEnum }>> {
    const removed = new Set(
      (input.peerOverrides?.remove ?? []).map((ticker) => ticker.trim().toUpperCase()),
    );

    const sourcePeers = (await this.peersProvider.getPeers(targetAssetId))
      .filter((peer) => peer.ticker !== targetAssetId.ticker)
      .filter((peer) => !removed.has(peer.ticker))
      .map((assetId) => ({
        assetId,
        source: GapFinderPeerGroupSourceEnum.FMP_STOCK_PEERS,
      }));

    const sourceTickers = new Set(sourcePeers.map((peer) => peer.assetId.ticker));
    const addedPeers = (input.peerOverrides?.add ?? [])
      .map((ticker) => buildAssetId({ ticker }))
      .filter((assetId) => !sourceTickers.has(assetId.ticker) && !removed.has(assetId.ticker))
      .map((assetId) => ({ assetId, source: GapFinderPeerGroupSourceEnum.MANUAL }));

    return [...sourcePeers, ...addedPeers];
  }

  /** Persists the target→peer link once — an existing link is left untouched. */
  private async persistPeerLink(
    targetCompany: GapFinderCompany,
    peerCompany: GapFinderCompany,
    source: GapFinderPeerGroupSourceEnum,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const existingLinks = await this.getPeerGroupsHandler.main(
      {
        where: {
          companyId: { eq: targetCompany.id },
          peerCompanyId: { eq: peerCompany.id },
        },
      },
      undefined,
      handlerMeta,
    );

    if (existingLinks.length > 0) {
      return;
    }

    await this.createPeerGroupHandler.main(
      {
        id: uuid(),
        companyId: targetCompany.id,
        peerCompanyId: peerCompany.id,
        source,
        isActive: true,
      },
      handlerMeta,
    );
  }

  /**
   * Design D8 (Option B): a SEPARATE group-level step, run once after target + all peers are
   * ingested. Reads back the group's persisted `annual-financial` rows (so it sees BOTH freshly
   * written rows and rows a cached company already had), builds the distinct
   * `(reportingCurrency, fiscalPeriodEnd)` pairs (deduplicated — two peers sharing EUR and the
   * same fiscal close resolve via a SINGLE `FxRateProvider` call), skips pairs whose currency
   * already equals `COMPARISON_CURRENCY` (no conversion needed) and pairs already persisted
   * (D6 idempotency), then resolves the rest. A pair the source cannot resolve degrades
   * honestly (D5/FR-18) — it is annotated, NEVER fabricated, and never aborts the run.
   */
  private async resolveGroupFxRates(
    companies: GapFinderCompany[],
    handlerMeta?: HandlerMeta,
  ): Promise<FxResolutionSummary> {
    const comparisonCurrency = this.configService
      .get<string>('COMPARISON_CURRENCY', DEFAULT_COMPARISON_CURRENCY)
      .toUpperCase();

    const companyIds = companies.map((company) => company.id);

    if (companyIds.length === 0) {
      return { resolvedPairs: 0, skippedExistingPairs: 0, degraded: [] };
    }

    const rows: GapFinderAnnualFinancial[] = await this.getAnnualFinancialsHandler.main(
      { where: { companyId: { in: companyIds } } },
      undefined,
      handlerMeta,
    );

    const currencyByCompanyId = new Map(
      companies.map((company) => [company.id, (company.reportingCurrency ?? '').toUpperCase()]),
    );

    const pairs = this.distinctFxPairs(rows, currencyByCompanyId, comparisonCurrency);

    if (pairs.length === 0) {
      return { resolvedPairs: 0, skippedExistingPairs: 0, degraded: [] };
    }

    const existingKeys = await this.loadExistingFxRateKeys(comparisonCurrency, handlerMeta);
    // Tracks resolved `(base, rateDate)` keys staged in THIS run — guards against two distinct
    // `fiscalPeriodEnd`s (e.g. a Saturday and a Sunday close) resolving to the same business day.
    const resolvedKeys = new Set<string>();

    const toCreate: GapFinderCreateFxRateInput[] = [];
    const degraded: FxDegradedPair[] = [];
    let skippedExistingPairs = 0;
    const ingestedAt = new Date().toISOString();

    for (const pair of pairs) {
      // Cheap pre-call skip: only fires when `fiscalPeriodEnd` itself IS the persisted business
      // day (a FRED-call reduction). It must NOT be the source of idempotency — see below.
      if (existingKeys.has(this.fxPairKey(pair.base, pair.date))) {
        skippedExistingPairs += 1;
        continue;
      }

      try {
        const canonical = await this.fxRateProvider.getFxRate(
          pair.base,
          comparisonCurrency,
          pair.date,
        );
        // The real idempotency key: the RESOLVED business-day `rateDate`, never `fiscalPeriodEnd`.
        // A weekend/holiday close resolves to a different, earlier date than what was requested —
        // checking here (post-resolution) is what makes re-ingest and intra-batch duplicates safe.
        const resolvedKey = this.fxPairKey(
          canonical.baseCurrency,
          this.toDateOnly(canonical.rateDate),
        );

        if (existingKeys.has(resolvedKey) || resolvedKeys.has(resolvedKey)) {
          skippedExistingPairs += 1;
          continue;
        }

        resolvedKeys.add(resolvedKey);
        toCreate.push({
          id: uuid(),
          baseCurrency: canonical.baseCurrency,
          quoteCurrency: canonical.quoteCurrency,
          rateDate: canonical.rateDate,
          rate: Number(canonical.rate.toFixed(FX_RATE_SCALE)),
          source: canonical.source,
          ingestedAt,
        });
      } catch (error) {
        // D5/FR-18: honest degradation — no synthetic rate, ever.
        degraded.push({
          baseCurrency: pair.base,
          rateDate: pair.date,
          reason: `${(error as Error).name}: ${(error as Error).message}`,
        });
      }
    }

    if (toCreate.length > 0) {
      await this.createFxRatesHandler.main(toCreate, handlerMeta);
    }

    return { resolvedPairs: toCreate.length, skippedExistingPairs, degraded };
  }

  /** Distinct `(base, fiscalPeriodEnd)` pairs the group needs, excluding same-currency rows. */
  private distinctFxPairs(
    rows: GapFinderAnnualFinancial[],
    currencyByCompanyId: Map<string, string>,
    comparisonCurrency: string,
  ): Array<{ base: string; date: string }> {
    const seen = new Set<string>();
    const pairs: Array<{ base: string; date: string }> = [];

    for (const row of rows) {
      // D10 (7B.5): the AUTHORITATIVE currency is per-statement (`reportedCurrency`, captured from
      // FMP's income-statement). `company.reportingCurrency` is only a fallback for older rows that
      // predate this capture — for ADRs (SONY/TSM) it is the USD quote currency, NOT the statement
      // currency, so keying off it would silently skip the JPY/TWD pairs the group actually needs.
      const base =
        (row.reportedCurrency ?? '').trim().toUpperCase() || currencyByCompanyId.get(row.companyId);
      const rawDate = row.fiscalPeriodEnd;

      if (!base || base === comparisonCurrency || !rawDate) {
        continue;
      }

      const date = this.toDateOnly(rawDate);
      const key = this.fxPairKey(base, date);

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);
      pairs.push({ base, date });
    }

    return pairs;
  }

  /** All already-persisted `(baseCurrency, rateDate)` keys for `quoteCurrency` (D6 idempotency). */
  private async loadExistingFxRateKeys(
    comparisonCurrency: string,
    handlerMeta?: HandlerMeta,
  ): Promise<Set<string>> {
    const existingRates = await this.getFxRatesHandler.main(
      { where: { quoteCurrency: { eq: comparisonCurrency } } },
      undefined,
      handlerMeta,
    );

    return new Set(
      existingRates.map((rate) =>
        this.fxPairKey(rate.baseCurrency, this.toDateOnly(rate.rateDate)),
      ),
    );
  }

  private fxPairKey(base: string, date: string): string {
    return `${base}|${date}`;
  }

  /** Drizzle `date`/`dateTime` columns arrive as ISO strings — compare on the date part only. */
  private toDateOnly(isoDate: string): string {
    return isoDate.slice(0, 10);
  }

  private buildSummary(
    target: CompanyIngestionResult,
    peers: CompanyIngestionResult[],
    fx: FxResolutionSummary,
  ): IngestionSummary {
    const all = [target, ...peers];

    return {
      target,
      peers,
      fx,
      totals: {
        ingested: all.filter((result) => result.status === COMPANY_INGESTION_STATUS.INGESTED)
          .length,
        cached: all.filter((result) => result.status === COMPANY_INGESTION_STATUS.CACHED).length,
        quarantined: all.reduce((sum, result) => sum + result.quarantinedRows, 0),
        degraded: all.filter((result) => result.status === COMPANY_INGESTION_STATUS.DEGRADED)
          .length,
      },
    };
  }

  /**
   * Directed backfill (design D10 of add-gap-finder-historical-price) — resolves the price
   * series for one company/ticker over `[from, to]` and persists it idempotently, keyed by the
   * RESOLVED `priceDate` the source returns (D8's lesson, applied here identically to
   * `resolveGroupFxRates`): a re-ingest of an overlapping window must not duplicate rows, and
   * two rows resolving to the same date within a single batch must collapse to one. NOT called
   * from `ingestTicker` — see the class doc comment for why. A ticker the source cannot resolve
   * at all degrades honestly (D5/FR-18): the typed error is annotated, never a fabricated row.
   */
  async ingestHistoricalPriceSeries(
    companyId: string,
    ticker: string,
    from: string,
    to: string,
    handlerMeta?: HandlerMeta,
  ): Promise<HistoricalPriceIngestionResult> {
    let series;
    try {
      series = await this.historicalPriceProvider.getPriceSeries(ticker, from, to);
    } catch (error) {
      return {
        ticker,
        resolvedRows: 0,
        skippedExistingRows: 0,
        degradedRows: 0,
        degradedReason: `${(error as Error).name}: ${(error as Error).message}`,
      };
    }

    const existingRows = await this.getHistoricalPricesHandler.main(
      { where: { companyId: { eq: companyId } } },
      undefined,
      handlerMeta,
    );
    const existingDates = new Set(
      existingRows.map((row: { priceDate: string }) => this.toDateOnly(row.priceDate)),
    );
    // Intra-batch dedup: guards against the source returning two rows for the SAME resolved
    // date within one call (data-quality edge case) — mirrors `resolveGroupFxRates`'s `resolvedKeys`.
    const seenDates = new Set<string>();

    const rowsToPersist: GapFinderCreateHistoricalPriceInput[] = [];
    let skippedExistingRows = 0;
    const ingestedAt = new Date().toISOString();

    for (const point of series) {
      const resolvedDate = this.toDateOnly(point.priceDate);

      if (existingDates.has(resolvedDate) || seenDates.has(resolvedDate)) {
        skippedExistingRows += 1;
        continue;
      }

      seenDates.add(resolvedDate);
      rowsToPersist.push({
        id: uuid(),
        companyId,
        priceDate: point.priceDate,
        close: Number(point.close.toFixed(HISTORICAL_PRICE_CLOSE_SCALE)),
        marketCap: this.roundMarketCap(point.marketCap),
        source: point.source,
        ingestedAt,
      });
    }

    const { resolvedRows, degradedRows } = await this.persistHistoricalPriceRows(
      ticker,
      rowsToPersist,
      handlerMeta,
    );

    return { ticker, resolvedRows, skippedExistingRows, degradedRows };
  }

  /** `historical-price.marketCap` is `decimal(18,2)`, nullable — round a value, pass null/undefined through. */
  private roundMarketCap(marketCap: number | null | undefined): number | null | undefined {
    if (marketCap === undefined || marketCap === null) {
      return marketCap;
    }

    return Number(marketCap.toFixed(HISTORICAL_PRICE_MARKET_CAP_SCALE));
  }

  /**
   * Persists as ONE bulk insert when possible — the happy path, same single `INSERT ... VALUES`
   * cost as before. `GapFinderCreateHistoricalPricesHandler` (CLI-generated) issues a single
   * statement for the whole array (see `GapFinderDrizzleHistoricalPriceRepository.insert`), so ONE
   * malformed row is enough to reject the ENTIRE batch. If that happens, fall back to persisting
   * row-by-row (reusing the same bulk handler with a 1-element array) so a single bad row degrades
   * and drops instead of aborting the rest of the ticker's backfill — the same keep-the-good-rows
   * spirit as `quarantineAndFilter` for annual financials (D5/FR-18 honest-degrade).
   */
  private async persistHistoricalPriceRows(
    ticker: string,
    rows: GapFinderCreateHistoricalPriceInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<{ resolvedRows: number; degradedRows: number }> {
    if (rows.length === 0) {
      return { resolvedRows: 0, degradedRows: 0 };
    }

    try {
      await this.createHistoricalPricesHandler.main(rows, handlerMeta);
      return { resolvedRows: rows.length, degradedRows: 0 };
    } catch (error) {
      this.logger.warn(
        `Historical price batch for "${ticker}" rejected — falling back to per-row persistence: ${(error as Error).name}: ${(error as Error).message}`,
      );
    }

    let resolvedRows = 0;
    let degradedRows = 0;

    for (const row of rows) {
      try {
        await this.createHistoricalPricesHandler.main([row], handlerMeta);
        resolvedRows += 1;
      } catch (error) {
        degradedRows += 1;
        this.logger.warn(
          `Historical price row for "${ticker}" on ${row.priceDate} degraded — ${(error as Error).name}: ${(error as Error).message}`,
        );
      }
    }

    return { resolvedRows, degradedRows };
  }
}
