/**
 * TDD spec for the V5 decisions-view presentational derives (add-gap-finder-decisions-watchlist,
 * task 7.2) — written FIRST (red). The page owns these derivations (design D7); ALL evaluation
 * (kill criteria, range, latent P/L) is BACKEND truth arriving in the snapshot — these derives
 * only map it to presentation: shell state, days waiting, P/L color tone, range badge and the
 * range-track marker position. Sin-dato is a first-class state (null in → 'no-data'/'neutral'
 * out), never a fabricated 0.
 */
import {
  deriveDaysWaiting,
  deriveDecisionsState,
  deriveKillDotTone,
  deriveLatentPnlTone,
  deriveRangeBadge,
  deriveRangeMarkerPct,
} from './decisions.derive';

describe('deriveDecisionsState — WorkbenchState mapping (design D7, 5 mandatory states)', () => {
  const base = {
    refetching: false,
    fetchError: false,
    watchlist: [] as { degraded: boolean }[],
    positions: [] as { degraded: boolean }[],
    hasStudyContext: false,
  };

  it('maps an in-flight refetch to loading', () => {
    expect(deriveDecisionsState({ ...base, refetching: true })).toBe('loading');
  });

  it('maps a failed fetch to error (error wins over degraded rows)', () => {
    expect(
      deriveDecisionsState({ ...base, fetchError: true, watchlist: [{ degraded: true }] }),
    ).toBe('error');
  });

  it('maps an empty snapshot WITHOUT study context to empty', () => {
    expect(deriveDecisionsState(base)).toBe('empty');
  });

  it('keeps the page normal on an empty snapshot WITH study context (the DecisionFlow must render)', () => {
    expect(deriveDecisionsState({ ...base, hasStudyContext: true })).toBe('normal');
  });

  it('maps any degraded watchlist row to degraded', () => {
    expect(
      deriveDecisionsState({
        ...base,
        watchlist: [{ degraded: false }, { degraded: true }],
      }),
    ).toBe('degraded');
  });

  it('maps any degraded position row to degraded', () => {
    expect(deriveDecisionsState({ ...base, positions: [{ degraded: true }] })).toBe('degraded');
  });

  it('maps a healthy non-empty snapshot to normal', () => {
    expect(deriveDecisionsState({ ...base, watchlist: [{ degraded: false }] })).toBe('normal');
  });
});

describe('deriveDaysWaiting — whole days since the watchlist item was created', () => {
  const now = new Date('2026-07-13T10:00:00.000Z');

  it('computes whole elapsed days (floor)', () => {
    expect(deriveDaysWaiting('2026-07-01T09:00:00.000Z', now)).toBe(12);
  });

  it('returns 0 the same day', () => {
    expect(deriveDaysWaiting('2026-07-13T01:00:00.000Z', now)).toBe(0);
  });

  it('returns null for a missing createdAt (sin-dato, never a fabricated 0)', () => {
    expect(deriveDaysWaiting(null, now)).toBeNull();
    expect(deriveDaysWaiting(undefined, now)).toBeNull();
  });

  it('returns null for an unparseable createdAt', () => {
    expect(deriveDaysWaiting('not-a-date', now)).toBeNull();
  });
});

describe('deriveLatentPnlTone — success/destructive color mapping', () => {
  it('positive P/L → positive tone', () => {
    expect(deriveLatentPnlTone(10.5)).toBe('positive');
  });

  it('negative P/L → negative tone', () => {
    expect(deriveLatentPnlTone(-3.2)).toBe('negative');
  });

  it('zero → neutral', () => {
    expect(deriveLatentPnlTone(0)).toBe('neutral');
  });

  it('missing quote (null P/L) → neutral, the page renders sin-dato', () => {
    expect(deriveLatentPnlTone(null)).toBe('neutral');
    expect(deriveLatentPnlTone(undefined)).toBe('neutral');
  });
});

describe('deriveRangeBadge — En rango / Fuera de rango / sin-dato', () => {
  it('inRange evaluation → in-range', () => {
    expect(deriveRangeBadge({ inRange: true, distancePct: 0 })).toBe('in-range');
  });

  it('out-of-range evaluation → out-of-range', () => {
    expect(deriveRangeBadge({ inRange: false, distancePct: 12.5 })).toBe('out-of-range');
  });

  it('no evaluation (TIMING wait or missing quote) → no-data, never a fabricated band', () => {
    expect(deriveRangeBadge(null)).toBe('no-data');
    expect(deriveRangeBadge(undefined)).toBe('no-data');
  });
});

describe('deriveRangeMarkerPct — live-price marker position on the range mini-track', () => {
  it('positions the quote proportionally inside [low, high]', () => {
    expect(deriveRangeMarkerPct(60, 70, 65)).toBe(50);
  });

  it('clamps below the low edge to 0', () => {
    expect(deriveRangeMarkerPct(60, 70, 40)).toBe(0);
  });

  it('clamps above the high edge to 100', () => {
    expect(deriveRangeMarkerPct(60, 70, 91)).toBe(100);
  });

  it('returns null when the range or the quote is missing (sin-dato)', () => {
    expect(deriveRangeMarkerPct(null, 70, 65)).toBeNull();
    expect(deriveRangeMarkerPct(60, null, 65)).toBeNull();
    expect(deriveRangeMarkerPct(60, 70, null)).toBeNull();
  });

  it('returns null for a degenerate range (high <= low)', () => {
    expect(deriveRangeMarkerPct(70, 60, 65)).toBeNull();
    expect(deriveRangeMarkerPct(70, 70, 70)).toBeNull();
  });
});

describe('deriveKillDotTone — evaluator status → dot color (design D7)', () => {
  it('OK → ok (green)', () => {
    expect(deriveKillDotTone('OK')).toBe('ok');
  });

  it('TRIGGERED → triggered (amber)', () => {
    expect(deriveKillDotTone('TRIGGERED')).toBe('triggered');
  });

  it('MANUAL and UNMEASURABLE → neutral (honest: not evaluated / not measurable)', () => {
    expect(deriveKillDotTone('MANUAL')).toBe('neutral');
    expect(deriveKillDotTone('UNMEASURABLE')).toBe('neutral');
  });
});
