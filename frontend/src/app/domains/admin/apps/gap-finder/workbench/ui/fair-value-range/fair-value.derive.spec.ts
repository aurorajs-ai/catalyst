/**
 * TDD spec for `deriveFairValuePositions` / `deriveUpsideRow` (spec `report-verdict-header`,
 * "FairValueRange positions bear/base/bull and current price on a track"). The positioning math
 * must clamp to `[0, 100]` (a price outside the bear-bull range never renders off-canvas) and must
 * degrade honestly (a `null` range renders "sin dato", never fabricated positions at fixed spots).
 */
import '@angular/compiler';
import { deriveAbsoluteValueRow, deriveFairValuePositions, deriveUpsideRow } from './fair-value.derive';

describe('deriveFairValuePositions', () => {
  it('maps bear to 0% and bull to 100% of the track', () => {
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: 100 });

    expect(positions.noData).toBe(false);
    expect(positions.bearPercent).toBe(0);
    expect(positions.bullPercent).toBe(100);
  });

  it('maps base proportionally between bear and bull', () => {
    // base is exactly halfway between 80 and 120 -> 50%.
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: 100 });

    expect(positions.basePercent).toBe(50);
  });

  it('positions the current price proportionally when inside the range', () => {
    // price=90 within [80,120] -> (90-80)/40 = 25%.
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: 90 });

    expect(positions.pricePercent).toBe(25);
  });

  it('clamps the price marker to the track end (100) when price exceeds fairValueHigh', () => {
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: 500 });

    expect(positions.pricePercent).toBe(100);
    expect(positions.pricePercent).toBeGreaterThanOrEqual(0);
    expect(positions.pricePercent).toBeLessThanOrEqual(100);
  });

  it('clamps the price marker to the track start (0) when price is below fairValueLow', () => {
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: 10 });

    expect(positions.pricePercent).toBe(0);
  });

  it('renders the no-data state (never fabricated positions) when the fair-value range is null', () => {
    const positions = deriveFairValuePositions({ low: null, base: null, high: null, price: 100 });

    expect(positions.noData).toBe(true);
    expect(positions.bearPercent).toBeNull();
    expect(positions.basePercent).toBeNull();
    expect(positions.bullPercent).toBeNull();
    expect(positions.pricePercent).toBeNull();
  });

  it('renders no-data only when the base is null (the real "no range" signal from the engine)', () => {
    const positions = deriveFairValuePositions({ low: 80, base: null, high: 120, price: 100 });

    expect(positions.noData).toBe(true);
  });

  it('renders bear+base+price normally when only the bull leg is gated null (the majority path: a ROIC/CAGR quality gate fails on bull while bear/base stay valid)', () => {
    const positions = deriveFairValuePositions({ low: 90, base: 120, high: null, price: 100 });

    expect(positions.noData).toBe(false);
    expect(positions.bearPercent).not.toBeNull();
    expect(positions.basePercent).not.toBeNull();
    expect(positions.pricePercent).not.toBeNull();
    expect(positions.bullPercent).toBeNull();
  });

  it('renders bear+bull+price normally when only the bear leg is null', () => {
    const positions = deriveFairValuePositions({ low: null, base: 100, high: 120, price: 100 });

    expect(positions.noData).toBe(false);
    expect(positions.basePercent).not.toBeNull();
    expect(positions.bullPercent).not.toBeNull();
    expect(positions.bearPercent).toBeNull();
  });

  it('does not throw and returns a null price position when price itself is null', () => {
    const positions = deriveFairValuePositions({ low: 80, base: 100, high: 120, price: null });

    expect(positions.noData).toBe(false);
    expect(positions.pricePercent).toBeNull();
  });

  it('handles a degenerate range (low === high) without dividing by zero', () => {
    const positions = deriveFairValuePositions({ low: 100, base: 100, high: 100, price: 100 });

    expect(Number.isFinite(positions.bearPercent)).toBe(true);
    expect(Number.isFinite(positions.basePercent)).toBe(true);
    expect(Number.isFinite(positions.bullPercent)).toBe(true);
  });
});

describe('deriveUpsideRow', () => {
  it('computes a positive bull upside when bull is above price', () => {
    const row = deriveUpsideRow({ low: 80, base: 100, high: 120, price: 100 });

    // (120-100)/100 * 100 = 20%
    expect(row.bullPct).toBeCloseTo(20, 10);
  });

  it('computes a negative bear upside when bear is below price', () => {
    const row = deriveUpsideRow({ low: 80, base: 100, high: 120, price: 100 });

    // (80-100)/100 * 100 = -20%
    expect(row.bearPct).toBeCloseTo(-20, 10);
  });

  it('prefers the persisted upsideBasePct for the base row over recomputing it', () => {
    // fairValueBase/price would compute (100-100)/100=0%, but the persisted engine value (7.5)
    // must win — this is the field the rest of the app (verdict scale, evolution series) reads.
    const row = deriveUpsideRow({ low: 80, base: 100, high: 120, price: 100, upsideBasePct: 7.5 });

    expect(row.basePct).toBe(7.5);
  });

  it('falls back to recomputing the base upside when upsideBasePct is not provided', () => {
    const row = deriveUpsideRow({ low: 80, base: 110, high: 120, price: 100 });

    expect(row.basePct).toBeCloseTo(10, 10);
  });

  it('returns null (never a fabricated number) for every leg when price is null', () => {
    const row = deriveUpsideRow({ low: 80, base: 100, high: 120, price: null });

    expect(row.bearPct).toBeNull();
    expect(row.basePct).toBeNull();
    expect(row.bullPct).toBeNull();
  });

  it('returns null for a leg whose fair-value input is null', () => {
    const row = deriveUpsideRow({ low: null, base: 100, high: 120, price: 100 });

    expect(row.bearPct).toBeNull();
  });
});

describe('deriveAbsoluteValueRow', () => {
  it('passes through the three absolute fair-value legs untouched (realistic case)', () => {
    const row = deriveAbsoluteValueRow({ low: 32.1, base: 48.6, high: 61.2 });

    expect(row).toEqual({ bearValue: 32.1, baseValue: 48.6, bullValue: 61.2 });
  });

  it('keeps the bull leg null when the engine gates it (bull-gated case) while bear/base pass through', () => {
    const row = deriveAbsoluteValueRow({ low: 90, base: 120, high: null });

    expect(row.bearValue).toBe(90);
    expect(row.baseValue).toBe(120);
    expect(row.bullValue).toBeNull();
  });

  it('keeps the bear leg null when only bear is gated', () => {
    const row = deriveAbsoluteValueRow({ low: null, base: 100, high: 120 });

    expect(row.bearValue).toBeNull();
    expect(row.baseValue).toBe(100);
    expect(row.bullValue).toBe(120);
  });

  it('never fabricates a value: an all-null input returns an all-null row', () => {
    const row = deriveAbsoluteValueRow({ low: null, base: null, high: null });

    expect(row).toEqual({ bearValue: null, baseValue: null, bullValue: null });
  });
});
