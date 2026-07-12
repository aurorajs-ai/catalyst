/**
 * TDD spec for `deriveDeltaView` (spec `report-verdict-header`, "Delta-vs-previous card renders the
 * engine's coarse attribution"). `hasPrevious: false` MUST render a first-study empty state, never
 * zero deltas; `comparable: false` MUST surface a comparability warning alongside the real deltas.
 */
import '@angular/compiler';
import { deriveDeltaView } from './delta.derive';
import type { StudyDeltaView } from '../../data-access/report.types';

function delta(overrides: Partial<StudyDeltaView> = {}): StudyDeltaView {
  return {
    hasPrevious: true,
    deltaScore: 4.2,
    deltaUpsideBasePct: 3.1,
    deltaVerdict: { previous: 'OVERVALUED', current: 'FAIRLY_VALUED' } as never,
    attribution: 'price',
    comparable: true,
    ...overrides,
  };
}

describe('deriveDeltaView — first study', () => {
  it('renders the "no-previous" variant when hasPrevious is false, with no fabricated zero deltas', () => {
    const view = deriveDeltaView(delta({ hasPrevious: false, deltaScore: null, deltaUpsideBasePct: null, deltaVerdict: null, attribution: null }));

    expect(view.variant).toBe('no-previous');
    expect(view.deltaScore).toBeNull();
    expect(view.deltaUpsideBasePct).toBeNull();
  });
});

describe('deriveDeltaView — comparability warning', () => {
  it('renders the "comparability-warning" variant when comparable is false', () => {
    const view = deriveDeltaView(delta({ comparable: false, attribution: 'composition_changed' }));

    expect(view.variant).toBe('comparability-warning');
    // The warning does NOT hide the deltas — they still render alongside it.
    expect(view.deltaScore).toBe(4.2);
    expect(view.attribution).toBe('composition_changed');
  });
});

describe('deriveDeltaView — normal case', () => {
  it('renders the "normal" variant and passes attribution/deltas through', () => {
    const view = deriveDeltaView(delta());

    expect(view.variant).toBe('normal');
    expect(view.attribution).toBe('price');
    expect(view.deltaScore).toBe(4.2);
    expect(view.deltaUpsideBasePct).toBe(3.1);
    expect(view.deltaVerdict).toEqual({ previous: 'OVERVALUED', current: 'FAIRLY_VALUED' });
  });

  it('classifies a positive deltaScore as "positive"', () => {
    const view = deriveDeltaView(delta({ deltaScore: 5 }));
    expect(view.scoreSign).toBe('positive');
  });

  it('classifies a negative deltaScore as "negative"', () => {
    const view = deriveDeltaView(delta({ deltaScore: -5 }));
    expect(view.scoreSign).toBe('negative');
  });

  it('classifies a null deltaScore as "neutral" (not a fabricated direction)', () => {
    const view = deriveDeltaView(delta({ deltaScore: null }));
    expect(view.scoreSign).toBe('neutral');
  });

  it('classifies deltaUpsideBasePct sign independently of deltaScore sign', () => {
    const view = deriveDeltaView(delta({ deltaScore: 5, deltaUpsideBasePct: -2 }));
    expect(view.scoreSign).toBe('positive');
    expect(view.upsideSign).toBe('negative');
  });
});
