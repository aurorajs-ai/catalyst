import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OmissionCostCard } from './omission-cost-card.component';

describe('OmissionCostCard', () => {
  let fixture: ComponentFixture<OmissionCostCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OmissionCostCard] }).compileComponents();
    fixture = TestBed.createComponent(OmissionCostCard);
  });

  it('renders no bar (0-width, no color class) for a category with n: 0 — sin-dato, never a fabricated bar', () => {
    fixture.componentRef.setInput('buckets', [
      { discardCategory: 'DEBT', meanReturnPct: null, n: 0 },
    ]);
    fixture.detectChanges();

    const bar = fixture.nativeElement.querySelector('[data-testid="omission-bar-DEBT"]');
    expect(bar).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('— sin dato');
  });

  it('renders a RED bar for a category whose discard cost money (positive return)', () => {
    fixture.componentRef.setInput('buckets', [
      { discardCategory: 'DEBT', meanReturnPct: 12, n: 3 },
    ]);
    fixture.detectChanges();

    const bar = fixture.nativeElement.querySelector('[data-testid="omission-bar-DEBT"]');
    expect(bar).not.toBeNull();
    expect(bar.className).toContain('destructive');
  });

  it('renders a GREEN bar for a category whose discard was correct (negative return)', () => {
    fixture.componentRef.setInput('buckets', [
      { discardCategory: 'VALUATION', meanReturnPct: -8, n: 2 },
    ]);
    fixture.detectChanges();

    const bar = fixture.nativeElement.querySelector('[data-testid="omission-bar-VALUATION"]');
    expect(bar).not.toBeNull();
    expect(bar.className).toContain('success');
  });

  it('renders the mono percentage label and the sample size n', () => {
    fixture.componentRef.setInput('buckets', [
      { discardCategory: 'DEBT', meanReturnPct: 12.34, n: 3 },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('12,3');
    expect(text).toContain('3');
  });
});
