import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FxFreshnessCard } from './fx-freshness-card.component';

describe('FxFreshnessCard', () => {
  let fixture: ComponentFixture<FxFreshnessCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FxFreshnessCard] }).compileComponents();
    fixture = TestBed.createComponent(FxFreshnessCard);
  });

  it('renders the sin-dato chip (never a fabricated pair) when the array is empty', () => {
    fixture.componentRef.setInput('rows', []);
    fixture.componentRef.setInput('noDataLabel', '— sin dato');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('— sin dato');
    expect(fixture.nativeElement.querySelector('[data-testid="fx-row"]')).toBeNull();
  });

  it('renders one row per pair, mono, sorted alphabetically', () => {
    fixture.componentRef.setInput('rows', [
      { pair: 'USD/JPY', rateDate: '2026-07-10', ingestedAt: '2026-07-10T00:00:00.000Z' },
      { pair: 'EUR/USD', rateDate: '2026-07-11', ingestedAt: '2026-07-11T00:00:00.000Z' },
    ]);
    fixture.componentRef.setInput('noDataLabel', '— sin dato');
    fixture.detectChanges();

    const rowEls = fixture.nativeElement.querySelectorAll('[data-testid="fx-row"]');
    expect(rowEls.length).toBe(2);
    expect(rowEls[0].textContent).toContain('EUR/USD');
    expect(rowEls[1].textContent).toContain('USD/JPY');
  });

  it('renders rateDate as dd/MM, TZ-stable — never fabricated via a Date round-trip (F1)', () => {
    fixture.componentRef.setInput('rows', [
      { pair: 'EUR/USD', rateDate: '2026-07-12', ingestedAt: '2026-07-12T00:00:00.000Z' },
    ]);
    fixture.componentRef.setInput('noDataLabel', '— sin dato');
    fixture.detectChanges();

    const row = fixture.nativeElement.querySelector('[data-testid="fx-row"]');
    expect(row.textContent).toContain('12/07');
    // A `formatEsTimestamp` round-trip through `new Date('2026-07-12')` local getters would
    // render 11/07 in a negative-UTC-offset zone — this must never appear.
    expect(row.textContent).not.toContain('11/07');
  });
});
