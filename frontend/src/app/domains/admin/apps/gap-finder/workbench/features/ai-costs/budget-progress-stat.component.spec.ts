/**
 * TDD spec for `BudgetProgressStat` (design D7/D9, add-gap-finder-ai-costs-view). Pins the F1
 * judgment-day fix: `@if (progressPct(); as pct)` truthy-checked the NUMBER `0`, so a configured
 * budget with zero month-to-date spend rendered the "presupuesto no configurado" branch instead of
 * a 0%-filled bar — indistinguishable from an actually unconfigured budget. Only `budgetUsd: null`
 * (via `deriveBudgetProgressPct` returning `null`) may render the unconfigured label.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BudgetProgressStat } from './budget-progress-stat.component';

describe('BudgetProgressStat', () => {
  let fixture: ComponentFixture<BudgetProgressStat>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BudgetProgressStat] });
    fixture = TestBed.createComponent(BudgetProgressStat);
  });

  it('renders the bar at 0% (NOT the unconfigured label) when a budget IS configured but month-to-date spend is exactly 0 (F1 falsy-zero fix)', () => {
    fixture.componentRef.setInput('monthToDateUsd', 0);
    fixture.componentRef.setInput('budgetUsd', 100);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="budget-unconfigured"]')).toBeNull();
    expect(el.querySelector('hlm-progress')).not.toBeNull();
    expect(el.querySelector('[data-testid="budget-threshold-marker"]')).not.toBeNull();
  });

  it('still renders the unconfigured label when the budget is genuinely null', () => {
    fixture.componentRef.setInput('monthToDateUsd', 0);
    fixture.componentRef.setInput('budgetUsd', null);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="budget-unconfigured"]')).not.toBeNull();
    expect(el.querySelector('hlm-progress')).toBeNull();
  });

  it('still renders the bar for a normal non-zero progress value', () => {
    fixture.componentRef.setInput('monthToDateUsd', 50);
    fixture.componentRef.setInput('budgetUsd', 100);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="budget-unconfigured"]')).toBeNull();
    expect(el.querySelector('hlm-progress')).not.toBeNull();
  });
});
