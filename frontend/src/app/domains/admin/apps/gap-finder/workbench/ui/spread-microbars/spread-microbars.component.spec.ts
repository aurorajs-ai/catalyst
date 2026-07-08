/**
 * TDD spec for `SpreadMicrobars` render layer — pins the fraction-to-percentage-point unit
 * conversion at the CALLER (this component), not at `deriveSubperiodSpread` (which correctly
 * stays a fraction — see `spread-microbars.derive.spec.ts`). Backend-verified: the engine
 * persists means/spreads as fractions (`backtest-metrics.spec.ts`: `topBottomSpread ≈ 0.45`), so
 * this component must convert ×100 before both the displayed "pp" value and the bar width scale.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { SubperiodBucketMeans } from '../../data-access/backtesting.types';
import { SpreadMicrobars } from './spread-microbars.component';

function subperiod(
  name: SubperiodBucketMeans['subperiod'],
  highlyUndervaluedMean: number | null,
  highlyOvervaluedMean: number | null,
): SubperiodBucketMeans {
  return {
    subperiod: name,
    bucketMeans: [
      { verdict: 'HIGHLY_OVERVALUED', mean: highlyOvervaluedMean, n: 8 },
      { verdict: 'OVERVALUED', mean: null, n: 0 },
      { verdict: 'FAIRLY_VALUED', mean: null, n: 0 },
      { verdict: 'UNDERVALUED', mean: null, n: 0 },
      { verdict: 'HIGHLY_UNDERVALUED', mean: highlyUndervaluedMean, n: 8 },
    ],
    isMonotonic: true,
  };
}

describe('SpreadMicrobars', () => {
  let fixture: ComponentFixture<SpreadMicrobars>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SpreadMicrobars] });
    fixture = TestBed.createComponent(SpreadMicrobars);
  });

  it('converts the fraction spread to percentage points for display (0.45 -> "45.0pp"), not the raw fraction', () => {
    // HIGHLY_UNDERVALUED 0.20 - HIGHLY_OVERVALUED (-0.25) = 0.45 (fraction), mirroring the
    // backend's `topBottomSpread ≈ 0.45` golden value.
    fixture.componentRef.setInput('subperiodStability', [subperiod('first', 0.2, -0.25)]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    // If the fraction were rendered unconverted, this would read "0,5pp" instead → FAILS.
    // es-ES formatting: comma decimal separator, not the raw `toFixed()` period.
    expect(text).toContain('45,0pp');
    expect(text).not.toContain('0,5pp');
  });

  it('scales the bar width from the percentage-point value, not the raw fraction (visibly proportional, not ~1.5%)', () => {
    fixture.componentRef.setInput('subperiodStability', [subperiod('first', 0.2, -0.25)]);
    fixture.detectChanges();

    const bar = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.bg-success, .bg-destructive',
    );
    // 45pp clamped against the 30pp visual cap -> full-width bar (100%). Pre-fix, the raw
    // fraction (0.45) divided by the 30pp cap produced a ~1.5% sliver — this pins the fix.
    expect(bar?.style.width).toBe('100%');
  });

  it('renders a proportional (non-clamped) width for a spread under the visual cap', () => {
    // HIGHLY_UNDERVALUED 0.10 - HIGHLY_OVERVALUED (-0.05) = 0.15 fraction -> 15pp -> 50% of the 30pp cap.
    fixture.componentRef.setInput('subperiodStability', [subperiod('second', 0.1, -0.05)]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    // es-ES formatting: comma decimal separator, not the raw `toFixed()` period.
    expect(text).toContain('15,0pp');

    const bar = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.bg-success, .bg-destructive',
    );
    expect(bar?.style.width).toBe('50%');
  });

  it('renders "sin dato" (never a computed value) when a bucket mean is null', () => {
    fixture.componentRef.setInput('subperiodStability', [subperiod('first', null, -0.05)]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('sin dato');
  });
});
