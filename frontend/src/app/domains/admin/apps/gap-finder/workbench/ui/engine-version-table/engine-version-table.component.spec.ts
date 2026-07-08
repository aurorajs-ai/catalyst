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
});
