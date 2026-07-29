import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DatePicker } from './date-picker.component';

/** Access protected/internal members via any-cast — standard Angular test pattern. */
// biome-ignore lint/suspicious/noExplicitAny: test-only access to internals
function priv(component: DatePicker): any {
  return component as unknown as Record<string, unknown>;
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('DatePicker', () => {
  let fixture: ComponentFixture<DatePicker>;
  let component: DatePicker;
  let componentRef: ComponentRef<DatePicker>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DatePicker],
    });

    fixture = TestBed.createComponent(DatePicker);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    fixture.detectChanges();
  });

  // ─── API surface: inputs ──────────────────────────────────────────────────

  it('should default value to null', () => {
    expect(component.value()).toBeNull();
  });

  it('should accept an ISO string via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', '2024-06-15');
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBe('2024-06-15');
  });

  it('should accept null via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBeNull();
  });

  // ─── String ↔ Date bridge: dateChange must store a string, never a Date ──

  it('stores a string (not a Date) after a dateChange emits a Date', () => {
    componentRef.setInput('value', '2024-01-15');
    fixture.detectChanges();

    // UTC midnight Date — simulates what BrnUtcDateAdapter.create() produces.
    const pickedDate = new Date(Date.UTC(2024, 5, 15)); // 2024-06-15 UTC midnight
    priv(component).onDateChange(pickedDate);

    const modelValue = component.value();
    expect(typeof modelValue).toBe('string');
    expect(Object.prototype.toString.call(modelValue)).not.toBe('[object Date]');
  });

  it('stores null when onDateChange receives undefined', () => {
    componentRef.setInput('value', '2024-01-15');
    fixture.detectChanges();

    priv(component).onDateChange(undefined);

    expect(component.value()).toBeNull();
  });

  // ─── UTC frame: valueAsDate() must use UTC calendar day ──────────────────

  it('valueAsDate() returns a Date whose UTC year/month/day match the date-only ISO string', () => {
    // In the UTC frame, '2026-06-13' → UTC midnight June 13.
    // This assertion is timezone-independent: UTC components must always be June 13.
    componentRef.setInput('value', '2026-06-13');
    fixture.detectChanges();

    const dateValue = priv(component).valueAsDate() as Date;
    expect(dateValue).toBeInstanceOf(Date);
    expect(dateValue.getUTCFullYear()).toBe(2026);
    expect(dateValue.getUTCMonth()).toBe(5); // 0-indexed → June
    expect(dateValue.getUTCDate()).toBe(13);
  });

  it('valueAsDate() returns undefined when value is null', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();

    expect(priv(component).valueAsDate()).toBeUndefined();
  });

  // ─── UTC round-trip: date-only ISO string must survive identity ───────────
  // These tests exercise the REAL path: setInput → valueAsDate() → onDateChange.
  // The UTC adapter emits a Date whose UTC components encode the picked day;
  // onDateChange must read UTC getters to produce the same YYYY-MM-DD.

  it('date-only round-trip identity: "2026-06-13" → valueAsDate → onDateChange → "2026-06-13"', () => {
    // Full product path for a standard date-only scalar.
    componentRef.setInput('value', '2026-06-13');
    fixture.detectChanges();

    // BrnUtcDateAdapter.create() produces a Date via Date.UTC — UTC components
    // represent the calendar day.  Mirror that: use Date.UTC.
    const pickerDate = priv(component).valueAsDate() as Date;
    expect(pickerDate).toBeInstanceOf(Date);

    priv(component).onDateChange(pickerDate);

    expect(component.value()).toBe('2026-06-13');
  });

  it('timestamp straddle-midnight round-trip: "2026-06-13T23:30:00Z" must stay on June 13', () => {
    // '2026-06-13T23:30:00Z' is Jun 13 in UTC but Jun 14 in UTC+2 (Europe/Madrid).
    // Pre-fix: onDateChange uses local getters → emits '2026-06-14T23:30:00Z' (wrong).
    // Post-fix: onDateChange uses UTC getters  → emits '2026-06-13T23:30:00Z' (correct).
    const isoInput = '2026-06-13T23:30:00Z';
    componentRef.setInput('value', isoInput);
    fixture.detectChanges();

    const pickerDate = priv(component).valueAsDate() as Date;
    // The UTC adapter represents the day via UTC components.
    // Verify the Date has the right UTC date (June 13).
    expect(pickerDate.getUTCDate()).toBe(13);

    priv(component).onDateChange(pickerDate);

    // The emitted string MUST be byte-identical to the input.
    expect(component.value()).toBe(isoInput);
  });

  it('timestamp where user picks a different day preserves the time suffix', () => {
    // Current value is a full ISO timestamp. User picks a new day (June 20).
    // The emitted value must reflect the new date while keeping the time portion.
    const isoTimestamp = '2026-06-13T15:30:00Z';
    componentRef.setInput('value', isoTimestamp);
    fixture.detectChanges();

    // Simulate BrnUtcDateAdapter emitting UTC midnight for June 20.
    const pickedDate = new Date(Date.UTC(2026, 5, 20)); // 2026-06-20 UTC midnight
    priv(component).onDateChange(pickedDate);

    const emitted = component.value() as string;
    expect(emitted).toContain('T');
    expect(emitted).toMatch(/^2026-06-20/);
    expect(emitted).toContain('T15:30:00Z');
  });

  it('emits a bare YYYY-MM-DD when the input value was date-only', () => {
    componentRef.setInput('value', '2026-06-13');
    fixture.detectChanges();

    // Simulate BrnUtcDateAdapter emitting UTC midnight for June 20.
    const pickedDate = new Date(Date.UTC(2026, 5, 20)); // 2026-06-20 UTC midnight
    priv(component).onDateChange(pickedDate);

    const emitted = component.value() as string;
    expect(emitted).toBe('2026-06-20');
    expect(emitted).not.toContain('T');
  });

  it('emits bare YYYY-MM-DD when value is null (initial pick)', () => {
    // value() is null → treated as date-only shape.
    fixture.detectChanges();

    const pickedDate = new Date(Date.UTC(2026, 5, 13)); // 2026-06-13 UTC midnight
    priv(component).onDateChange(pickedDate);

    expect(component.value()).toBe('2026-06-13');
  });

  it('emits bare YYYY-MM-DD for non-canonical current value (fallback branch)', () => {
    // A value that is neither null, date-only, nor a timestamp starting with T
    // should fall back to bare YYYY-MM-DD (do NOT blindly slice(10)).
    componentRef.setInput('value', 'not-a-real-date');
    fixture.detectChanges();

    const pickedDate = new Date(Date.UTC(2026, 5, 13));
    priv(component).onDateChange(pickedDate);

    expect(component.value()).toBe('2026-06-13');
    expect(component.value()).not.toContain('T');
  });
});
