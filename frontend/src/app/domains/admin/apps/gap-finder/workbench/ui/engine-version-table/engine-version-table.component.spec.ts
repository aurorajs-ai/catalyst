/**
 * TDD spec for `EngineVersionTable` render layer — pins the fraction-to-percentage-point unit
 * conversion for `topBottomSpread` (backend-verified fraction: `backtest-metrics.spec.ts`
 * `topBottomSpread ≈ 0.45`). `deriveEngineVersionRows` correctly passes the fraction through
 * unconverted (see `engine-version-table.derive.spec.ts`) — the conversion belongs here, at the
 * render layer, same pattern as `spread-microbars`.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EngineVersionTable } from './engine-version-table.component';
import type { EngineVersionRow } from './engine-version-table.derive';

function row(overrides: Partial<EngineVersionRow> = {}): EngineVersionRow {
  return {
    engineVersion: '1.0.0',
    isMonotonic: true,
    topBottomSpread: 0.45,
    n: 40,
    isMostRecent: true,
    hitRate: null,
    ...overrides,
  };
}

describe('EngineVersionTable', () => {
  let fixture: ComponentFixture<EngineVersionTable>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [EngineVersionTable] });
    fixture = TestBed.createComponent(EngineVersionTable);
  });

  it('converts the fraction topBottomSpread to percentage points for display (0.45 -> "45.0pp")', () => {
    fixture.componentRef.setInput('rows', [row({ topBottomSpread: 0.45 })]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    // If the fraction were rendered unconverted, this would read "0,5pp" instead → FAILS.
    // es-ES formatting: comma decimal separator, not the raw `toFixed()` period.
    expect(text).toContain('45,0pp');
    expect(text).not.toContain('0,5pp');
  });

  it('renders "sin dato" (never a computed value) when topBottomSpread is null', () => {
    fixture.componentRef.setInput('rows', [row({ topBottomSpread: null })]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('sin dato');
  });

  it('renders "sin dato" for hit-rate when hitRate is null (still the default until lit up)', () => {
    fixture.componentRef.setInput('rows', [row({ hitRate: null })]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('sin dato');
  });

  it('renders the lit-up hit-rate percentage when hitRate has a rate (task 7.1)', () => {
    fixture.componentRef.setInput('rows', [row({ hitRate: { rate: 62.5, n: 40 } })]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('62,5');
  });

  it('renders the hit-rate footnote clarifying the figure is overall, not per version', () => {
    fixture.componentRef.setInput('rows', [row()]);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'Tasa global de acierto de todas las decisiones (no desglosada por versión)',
    );
  });
});
