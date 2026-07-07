/**
 * TDD spec for `NullableValue` — the "sin dato" chip presentation helper (tasks.md 5.3): a `null`
 * value MUST render the "— sin dato" chip, NEVER a computed/fallback zero. Reused by
 * spread-microbars and any future view that renders a possibly-absent metric.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NullableValue } from './nullable-value.component';

describe('NullableValue', () => {
  let fixture: ComponentFixture<NullableValue>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NullableValue] });
    fixture = TestBed.createComponent(NullableValue);
  });

  it('renders the "— sin dato" chip when value is null (not a zero)', () => {
    fixture.componentRef.setInput('value', null);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('sin dato');
    // If null were coerced to 0 for display, "0" would appear instead → FAILS.
    expect(text.trim()).not.toBe('0');
  });

  it('renders the formatted value with a suffix when value is a number', () => {
    fixture.componentRef.setInput('value', 12.34);
    fixture.componentRef.setInput('suffix', 'pp');
    fixture.componentRef.setInput('digits', 1);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    // es-ES formatting: comma decimal separator, not the raw `toFixed()` period.
    expect(text).toContain('12,3pp');
    expect(text).not.toContain('12.3pp');
    expect(text).not.toContain('sin dato');
  });

  it('renders zero as "0", distinguishing it from null (zero is real data)', () => {
    fixture.componentRef.setInput('value', 0);
    fixture.componentRef.setInput('digits', 0);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text.trim()).toContain('0');
    expect(text).not.toContain('sin dato');
  });
});
