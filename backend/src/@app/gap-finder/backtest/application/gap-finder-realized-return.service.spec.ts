import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Test } from '@nestjs/testing';
import { GapFinderRealizedReturnService } from './gap-finder-realized-return.service';

const COMPANY_ID = 'company-aapl';

describe('GapFinderRealizedReturnService (design D5 — fwdReturn from point-in-time prices)', () => {
  let service: GapFinderRealizedReturnService;

  const getHistoricalPricesHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        GapFinderRealizedReturnService,
        { provide: GapFinderGetHistoricalPricesHandler, useValue: getHistoricalPricesHandler },
      ],
    }).compile();

    service = moduleRef.get(GapFinderRealizedReturnService);
  });

  /**
   * Resolves a `priceDate.lte` cutoff the SAME way the real
   * `GapFinderGetHistoricalPricesHandler` + Drizzle repository do: "most recent row with
   * `priceDate <= cutoff`" — never an exact-key lookup. `pricesByDate` is treated as an
   * unordered fixture set (sorted internally); the mock returns `[]` only when NO row at all
   * has a `priceDate <= cutoff` (i.e. the cutoff is before the earliest fixture row).
   *
   * This real `<=` resolution matters: an exact-key mock would return `[]` on any cutoff that
   * doesn't land on a fixture date, which can make a "no coverage" assertion pass for the WRONG
   * reason (mock miss) instead of the real reason (staleness/absence). See FIX 2 in
   * `add-gap-finder-backtest-runner` phase 3b-ii review.
   */
  function mockPricesByLteCutoff(pricesByDate: Record<string, number>): void {
    const sortedRows = Object.entries(pricesByDate)
      .map(([priceDate, close]) => ({ priceDate, close }))
      .sort((a, b) => (a.priceDate < b.priceDate ? -1 : a.priceDate > b.priceDate ? 1 : 0));

    getHistoricalPricesHandler.main.mockImplementation(
      async (query: { where: { priceDate: { lte: string } } }) => {
        const cutoff = query.where.priceDate.lte;
        const candidates = sortedRows.filter((row) => row.priceDate <= cutoff);
        const latest = candidates[candidates.length - 1];
        return latest === undefined ? [] : [{ close: latest.close, priceDate: latest.priceDate }];
      },
    );
  }

  it('resolves fwdReturn6M/12M/24M from two point-in-time prices each, hand-computed', async () => {
    // asOf 2018-03-31 (a quarter-end): 100. +6m -> 2018-09-30: 110. +12m -> 2019-03-31: 120.
    // +24m -> 2020-03-31: 150. Hand-computed: 110/100-1=0.10, 120/100-1=0.20, 150/100-1=0.50.
    mockPricesByLteCutoff({
      '2018-03-31': 100,
      '2018-09-30': 110,
      '2019-03-31': 120,
      '2020-03-31': 150,
    });

    const horizons = await service.resolveHorizons(COMPANY_ID, '2018-03-31');

    expect(horizons.fwdReturn6M).toBeCloseTo(0.1, 10);
    expect(horizons.fwdReturn12M).toBeCloseTo(0.2, 10);
    expect(horizons.fwdReturn24M).toBeCloseTo(0.5, 10);
  });

  it('queries historical-price with the resolveHistoricalSnapshot pattern: where+order desc+limit 1', async () => {
    mockPricesByLteCutoff({ '2018-03-31': 100, '2018-09-30': 110 });

    await service.resolveHorizons(COMPANY_ID, '2018-03-31');

    expect(getHistoricalPricesHandler.main).toHaveBeenCalledWith(
      {
        where: { companyId: { eq: COMPANY_ID }, priceDate: { lte: '2018-03-31' } },
        order: [{ field: 'priceDate', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      undefined,
    );
  });

  it('Case A (staleness bug repro): a forward lookup that resolves to a STALE pre-existing row (>7 days before the horizon) degrades to NULL, never a fabricated return', async () => {
    // asOf 2018-03-31: 100. The price series stops at 2019-03-31: 120 (e.g. delisted, or the
    // backfill window ends there) — there is NO row anywhere near the 24m horizon (2020-03-31).
    // Real `<=` semantics (FIX 2) mean the forward query for 2020-03-31 DOES find a row — the
    // 2019-03-31 one, since it is the most recent row `<= 2020-03-31`. That row is 365 days
    // (way more than MAX_FORWARD_STALENESS_DAYS=7) before the horizon, so FIX 1's staleness
    // check must reject it as "not covered", NOT silently reuse it as a fabricated return.
    // Pre-FIX-1 behavior: this resolved to 120/100-1 = 0.20 (a fabricated, stale return).
    mockPricesByLteCutoff({
      '2018-03-31': 100,
      '2018-09-30': 110,
      '2019-03-31': 120,
      // 2020-03-31 intentionally absent — the series has stopped before the 24m horizon.
    });

    const horizons = await service.resolveHorizons(COMPANY_ID, '2018-03-31');

    // 6M horizon (2018-09-30) and 12M horizon (2019-03-31) both land EXACTLY on a real row
    // (0-day staleness) — hand-computed: 110/100-1=0.10, 120/100-1=0.20.
    expect(horizons.fwdReturn6M).toBeCloseTo(0.1, 10);
    expect(horizons.fwdReturn12M).toBeCloseTo(0.2, 10);
    // 24M horizon: the only candidate row (2019-03-31) is stale relative to 2020-03-31 -> null.
    expect(horizons.fwdReturn24M).toBeNull();
  });

  it('Case B (normal, covered): a forward row a few days before the horizon (within the staleness window) resolves to a real, hand-computed return', async () => {
    // asOf 2020-01-15: 200. 6M horizon -> 2020-07-15 (Jan 15 + 6 months, no month-length
    // clamping needed). The only forward-looking row is 2020-07-10 (5 days before the horizon,
    // inside the 7-day staleness window) at 240 — e.g. the exact horizon date fell on a weekend
    // and the nearest prior trading day is 5 days earlier. Hand-computed: 240/200-1 = 0.20.
    mockPricesByLteCutoff({
      '2020-01-15': 200,
      '2020-07-10': 240,
    });

    const horizons = await service.resolveHorizons(COMPANY_ID, '2020-01-15');

    expect(horizons.fwdReturn6M).toBeCloseTo(0.2, 10);
  });

  it('a missing asOf price degrades ALL horizons to NULL and skips the horizon lookups entirely', async () => {
    mockPricesByLteCutoff({}); // no row resolves for any cutoff, including asOf itself.

    const horizons = await service.resolveHorizons(COMPANY_ID, '2018-03-31');

    expect(horizons).toEqual({ fwdReturn6M: null, fwdReturn12M: null, fwdReturn24M: null });
    // Only the asOf lookup ran — no wasted horizon queries once the denominator is unresolvable.
    expect(getHistoricalPricesHandler.main).toHaveBeenCalledTimes(1);
  });
});
