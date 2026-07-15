import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StuckRunsCard } from './stuck-runs-card.component';

const NOW = new Date('2026-07-14T12:00:00.000Z').getTime();

describe('StuckRunsCard', () => {
  let fixture: ComponentFixture<StuckRunsCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StuckRunsCard] }).compileComponents();
    fixture = TestBed.createComponent(StuckRunsCard);
    fixture.componentRef.setInput('nowMs', NOW);
  });

  it('shows the explicit "clean" positive state when isClean is true (F7 — computed by the page)', () => {
    fixture.componentRef.setInput('stuckRuns', []);
    fixture.componentRef.setInput('recentFailures', { count: 0, lastError: null });
    fixture.componentRef.setInput('isClean', true);
    fixture.componentRef.setInput('cleanLabel', 'Pipeline limpio');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pipeline limpio');
    expect(fixture.nativeElement.querySelector('[data-testid="stuck-run-row"]')).toBeNull();
  });

  it('renders a stuck-run row with the ticker and relative age, and does NOT show the clean state', () => {
    fixture.componentRef.setInput('stuckRuns', [
      {
        id: '1',
        ticker: 'AAPL',
        status: 'RUNNING',
        currentStep: 'INGESTION',
        updatedAt: new Date(NOW - 45 * 60_000).toISOString(),
      },
    ]);
    fixture.componentRef.setInput('recentFailures', { count: 0, lastError: null });
    fixture.componentRef.setInput('isClean', false);
    fixture.componentRef.setInput('cleanLabel', 'Pipeline limpio');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('AAPL');
    expect(text).toContain('hace 45 min');
    expect(text).not.toContain('Pipeline limpio');
  });

  it('renders the recent-failures count and truncated last error', () => {
    fixture.componentRef.setInput('stuckRuns', []);
    fixture.componentRef.setInput('recentFailures', { count: 3, lastError: 'x'.repeat(200) });
    fixture.componentRef.setInput('isClean', false);
    fixture.componentRef.setInput('cleanLabel', 'Pipeline limpio');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('3');
    expect(text).toContain('…');
    expect(text.length).toBeLessThan(400);
  });

  it('does NOT show the clean state when isClean is false, even with empty stuckRuns/zero failures (F7 regression guard)', () => {
    // Guards against the card silently re-deriving its own "clean" predicate again — isClean is
    // the page's call, the card must trust it verbatim, never recompute it from the raw inputs.
    fixture.componentRef.setInput('stuckRuns', []);
    fixture.componentRef.setInput('recentFailures', { count: 0, lastError: null });
    fixture.componentRef.setInput('isClean', false);
    fixture.componentRef.setInput('cleanLabel', 'Pipeline limpio');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Pipeline limpio');
  });
});
