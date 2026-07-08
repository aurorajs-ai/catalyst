/**
 * TDD spec for `deriveVerdictScale` (spec `report-verdict-header`, "VerdictScale renders the
 * 5-level verdict with semantic color"). Pins the fixed axis order (Muy sobrevalorada -> Muy
 * infravalorada), which bar is active, and that ONLY the active bar carries a semantic color — the
 * rest stay `muted` regardless of their own verdict.
 */
import '@angular/compiler';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { deriveVerdictScale, VERDICT_SCALE_ORDER } from './verdict-scale.derive';

describe('VERDICT_SCALE_ORDER', () => {
  it('is fixed, worst to best: HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED', () => {
    expect(VERDICT_SCALE_ORDER).toEqual([
      GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED,
      GapFinderStudyVerdictEnum.OVERVALUED,
      GapFinderStudyVerdictEnum.FAIRLY_VALUED,
      GapFinderStudyVerdictEnum.UNDERVALUED,
      GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED,
    ]);
  });
});

describe('deriveVerdictScale', () => {
  it('raises the first bar with a destructive tone for HIGHLY_OVERVALUED', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED);

    expect(view.activeIndex).toBe(0);
    expect(view.activeTone).toBe('destructive');
    expect(view.bars[0]).toEqual({
      verdict: GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED,
      active: true,
      tone: 'destructive',
    });
  });

  it('raises the second bar with a destructive tone for OVERVALUED', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.OVERVALUED);

    expect(view.activeIndex).toBe(1);
    expect(view.activeTone).toBe('destructive');
  });

  it('raises the middle bar with a neutral tone for FAIRLY_VALUED', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.FAIRLY_VALUED);

    expect(view.activeIndex).toBe(2);
    expect(view.activeTone).toBe('muted');
  });

  it('raises the fourth bar with a success tone for UNDERVALUED', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.UNDERVALUED);

    expect(view.activeIndex).toBe(3);
    expect(view.activeTone).toBe('success');
  });

  it('raises the fifth (last) bar with a success tone for HIGHLY_UNDERVALUED', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED);

    expect(view.activeIndex).toBe(4);
    expect(view.activeTone).toBe('success');
  });

  it('mutes every bar except the active one, regardless of its own verdict', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.UNDERVALUED);

    // Pins the "resto --muted" rule: HIGHLY_OVERVALUED and OVERVALUED (which WOULD be destructive
    // if active) must render muted here because they are NOT the active bar.
    const inactiveBars = view.bars.filter((bar) => !bar.active);
    expect(inactiveBars).toHaveLength(4);
    expect(inactiveBars.every((bar) => bar.tone === 'muted')).toBe(true);
  });

  it('always returns exactly 5 bars in the fixed order, independent of the active verdict', () => {
    const view = deriveVerdictScale(GapFinderStudyVerdictEnum.FAIRLY_VALUED);

    expect(view.bars.map((bar) => bar.verdict)).toEqual(VERDICT_SCALE_ORDER);
  });
});
