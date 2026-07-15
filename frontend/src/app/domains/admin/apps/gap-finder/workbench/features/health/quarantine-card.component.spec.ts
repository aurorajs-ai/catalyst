import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuarantineCard } from './quarantine-card.component';

describe('QuarantineCard', () => {
  let fixture: ComponentFixture<QuarantineCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [QuarantineCard] }).compileComponents();
    fixture = TestBed.createComponent(QuarantineCard);
  });

  it('renders a real, positively-styled 0 when the tray is empty (not sin-dato)', () => {
    fixture.componentRef.setInput('quarantine', { total: 0, groups: [] });
    fixture.detectChanges();

    const total = fixture.nativeElement.querySelector('[data-testid="quarantine-total"]');
    expect(total.textContent).toContain('0');
    expect(total.className).toContain('success');
    expect(fixture.nativeElement.textContent).not.toContain('sin dato');
  });

  it('renders the pending total and a mono count per (ruleViolated, source) group', () => {
    fixture.componentRef.setInput('quarantine', {
      total: 5,
      groups: [
        { ruleViolated: 'UNKNOWN_TICKER', source: 'fmp', count: 3 },
        { ruleViolated: 'MALFORMED_PAYLOAD', source: 'fred', count: 2 },
      ],
    });
    fixture.detectChanges();

    const total = fixture.nativeElement.querySelector('[data-testid="quarantine-total"]');
    expect(total.textContent).toContain('5');
    expect(total.className).not.toContain('success');

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('UNKNOWN_TICKER');
    expect(text).toContain('fmp');
    expect(text).toContain('3');
    expect(text).toContain('MALFORMED_PAYLOAD');
  });
});
