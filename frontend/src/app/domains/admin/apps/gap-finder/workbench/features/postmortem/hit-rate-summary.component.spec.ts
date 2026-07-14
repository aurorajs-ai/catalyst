import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HitRateSummary } from './hit-rate-summary.component';

describe('HitRateSummary', () => {
  let fixture: ComponentFixture<HitRateSummary>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HitRateSummary] }).compileComponents();
    fixture = TestBed.createComponent(HitRateSummary);
  });

  it('renders "— sin dato" for a cube with n: 0, never a fabricated 0%', () => {
    fixture.componentRef.setInput('buckets', [{ verdict: 'HIGHLY_OVERVALUED', rate: null, n: 0 }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('— sin dato');
  });

  it('colors a >=60% bucket green (success)', () => {
    fixture.componentRef.setInput('buckets', [{ verdict: 'UNDERVALUED', rate: 75, n: 4 }]);
    fixture.detectChanges();

    const bar = fixture.nativeElement.querySelector('[data-testid="hit-rate-bar-UNDERVALUED"]');
    expect(bar.className).toContain('success');
  });

  it('colors a <50% bucket amber (warning)', () => {
    fixture.componentRef.setInput('buckets', [{ verdict: 'OVERVALUED', rate: 20, n: 5 }]);
    fixture.detectChanges();

    const bar = fixture.nativeElement.querySelector('[data-testid="hit-rate-bar-OVERVALUED"]');
    expect(bar.className).toContain('warning');
  });

  it('renders the % and n for a matured cube', () => {
    fixture.componentRef.setInput('buckets', [{ verdict: 'FAIRLY_VALUED', rate: 66.6667, n: 6 }]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('66,7');
    expect(text).toContain('6');
  });
});
