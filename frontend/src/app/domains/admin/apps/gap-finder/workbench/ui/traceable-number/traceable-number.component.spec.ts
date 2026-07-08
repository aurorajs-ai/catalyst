/**
 * TDD spec for `TraceableNumber` (tasks.md 3.1): a `null` value renders the "sin dato" chip (via
 * `NullableValue`), never a dotted-underlined "null"; a real value renders the dotted-underline
 * marker with a tooltip naming the source + timestamp.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TraceableNumber } from './traceable-number.component';

describe('TraceableNumber', () => {
  let fixture: ComponentFixture<TraceableNumber>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TraceableNumber] });
    fixture = TestBed.createComponent(TraceableNumber);
  });

  it('renders the "sin dato" chip when value is null, with no tooltip marker', () => {
    fixture.componentRef.setInput('value', null);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('sin dato');
    expect(el.querySelector('[hlmtooltip]')).toBeNull();
  });

  it('renders the formatted value under a dotted-underline tooltip trigger when value is present', () => {
    fixture.componentRef.setInput('value', 3.4);
    fixture.componentRef.setInput('digits', 1);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('3,4');
    expect(el.textContent).not.toContain('sin dato');
    const trigger = el.querySelector('.decoration-dotted');
    expect(trigger).not.toBeNull();
  });

  it('builds the tooltip text from source + formatted timestamp', () => {
    fixture.componentRef.setInput('value', 3.4);
    fixture.componentRef.setInput('source', 'FMP');
    fixture.componentRef.setInput('timestamp', '2026-07-04T22:10:00.000Z');
    fixture.detectChanges();

    expect(fixture.componentInstance['tooltipText']()).toMatch(/^FMP · \d{2}\/\d{2} \d{2}:\d{2}$/);
  });

  it('falls back to just the source when timestamp is null (no fabricated date)', () => {
    fixture.componentRef.setInput('value', 3.4);
    fixture.componentRef.setInput('source', 'FMP');
    fixture.componentRef.setInput('timestamp', null);
    fixture.detectChanges();

    expect(fixture.componentInstance['tooltipText']()).toBe('FMP');
  });
});
