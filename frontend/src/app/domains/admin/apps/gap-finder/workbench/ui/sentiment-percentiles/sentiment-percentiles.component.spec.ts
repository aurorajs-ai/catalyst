/**
 * TDD spec for `SentimentPercentiles` (spec `report-verdict-header`, "Sentiment percentiles render
 * as a first-class no-data state"): all three horizons MUST render "sin dato" — never a percentage,
 * a bar, or any other fabricated signal, since the percentiles are `null` today (Fase 6 unbuilt).
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SentimentPercentiles } from './sentiment-percentiles.component';

describe('SentimentPercentiles', () => {
  let fixture: ComponentFixture<SentimentPercentiles>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SentimentPercentiles] });
    fixture = TestBed.createComponent(SentimentPercentiles);
    fixture.detectChanges();
  });

  it('renders the "sin dato" chip exactly 3 times (Corto/Medio/Largo), never a percentage', () => {
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect((text.match(/sin dato/g) ?? []).length).toBe(3);
    // If a real percentile ever leaked through here it would render a "%" character — this MUST
    // NOT happen: the sentiment block never fabricates a signal (ADR-005/BR-GAPFINDER-012).
    expect(text).not.toContain('%');
  });

  it('renders no progress bar / meter element (no microbars for a null percentile)', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="progressbar"]')).toBeNull();
  });
});
