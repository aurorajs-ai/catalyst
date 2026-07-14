import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlphaBadge } from './alpha-badge.component';

describe('AlphaBadge', () => {
  let fixture: ComponentFixture<AlphaBadge>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AlphaBadge] }).compileComponents();
    fixture = TestBed.createComponent(AlphaBadge);
  });

  it('renders "— sin dato" for BOTH benchmarks when alpha is null (v1: no TR-index source)', () => {
    fixture.componentRef.setInput('alphaVsSectorPct', null);
    fixture.componentRef.setInput('alphaVsMarketPct', null);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('— sin dato');
    // Two nullable-value sin-dato chips, one per benchmark.
    expect((text.match(/— sin dato/g) ?? []).length).toBe(2);
  });

  it('names the sector and market benchmark labels', () => {
    fixture.componentRef.setInput('sectorLabel', 'XLK TR (EUR)');
    fixture.componentRef.setInput('marketLabel', 'MSCI World (EUR)');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('XLK TR (EUR)');
    expect(text).toContain('MSCI World (EUR)');
  });

  it('renders a numeric alpha (pp) when a value IS present, not the sin-dato chip for that row', () => {
    fixture.componentRef.setInput('alphaVsSectorPct', 3.2);
    fixture.componentRef.setInput('alphaVsMarketPct', null);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('3,2');
    expect((text.match(/— sin dato/g) ?? []).length).toBe(1);
  });

  it('always shows the small-sample caveat', () => {
    fixture.componentRef.setInput('alphaVsSectorPct', null);
    fixture.componentRef.setInput('alphaVsMarketPct', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(fixture.componentInstance.caveatLabel());
  });
});
