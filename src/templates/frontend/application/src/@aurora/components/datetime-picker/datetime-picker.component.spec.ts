import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateTimePicker } from './datetime-picker.component';

/** Access protected/internal members via any-cast — standard Angular test pattern. */
// biome-ignore lint/suspicious/noExplicitAny: test-only access to internals
function priv(component: DateTimePicker): any {
  return component as unknown as Record<string, unknown>;
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('DateTimePicker', () => {
  let fixture: ComponentFixture<DateTimePicker>;
  let component: DateTimePicker;
  let componentRef: ComponentRef<DateTimePicker>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DateTimePicker],
    });

    fixture = TestBed.createComponent(DateTimePicker);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    fixture.detectChanges();
  });

  // ─── API surface: inputs ──────────────────────────────────────────────────

  it('should default value to null', () => {
    expect(component.value()).toBeNull();
  });

  it('should accept a full ISO datetime string via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', '2024-06-15T10:30:00Z');
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBe('2024-06-15T10:30:00Z');
  });

  it('should accept null via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBeNull();
  });

  // ─── valueAsDate: derived Date from model ────────────────────────────────

  it('valueAsDate() returns undefined when value is null', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();
    expect(priv(component).valueAsDate()).toBeUndefined();
  });

  it('valueAsDate() parses a full ISO datetime string to a Date with correct UTC components', () => {
    componentRef.setInput('value', '2026-06-13T14:30:00Z');
    fixture.detectChanges();

    const d = priv(component).valueAsDate() as Date;
    expect(d).toBeInstanceOf(Date);
    expect(d.getUTCFullYear()).toBe(2026);
    expect(d.getUTCMonth()).toBe(5); // 0-indexed → June
    expect(d.getUTCDate()).toBe(13);
  });

  // ─── timeString: derived HH:mm:ss from model ─────────────────────────────

  it('timeString() returns empty string when value is null', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();
    expect(priv(component).timeString()).toBe('');
  });

  it('timeString() extracts HH:mm:ss from a full ISO datetime string', () => {
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    fixture.detectChanges();
    expect(priv(component).timeString()).toBe('14:30:45');
  });

  it('timeString() handles midnight (00:00:00) correctly', () => {
    componentRef.setInput('value', '2026-06-13T00:00:00Z');
    fixture.detectChanges();
    expect(priv(component).timeString()).toBe('00:00:00');
  });

  // ─── onDateChange: date portion changes ──────────────────────────────────

  it('onDateChange sets null when date is undefined', () => {
    componentRef.setInput('value', '2026-06-13T10:00:00Z');
    fixture.detectChanges();

    priv(component).onDateChange(undefined);

    expect(component.value()).toBeNull();
  });

  it('onDateChange stores a string, never a Date', () => {
    const pickedDate = new Date(Date.UTC(2026, 5, 15)); // 2026-06-15 UTC midnight
    priv(component).onDateChange(pickedDate);

    expect(typeof component.value()).toBe('string');
  });

  it('onDateChange combines new UTC date prefix with existing time suffix', () => {
    componentRef.setInput('value', '2026-06-13T15:30:45Z');
    fixture.detectChanges();

    const pickedDate = new Date(Date.UTC(2026, 5, 20)); // 2026-06-20
    priv(component).onDateChange(pickedDate);

    expect(component.value()).toBe('2026-06-20T15:30:45Z');
  });

  it('onDateChange emits YYYY-MM-DDTHH:mm:ssZ using 00:00:00 when no time was set', () => {
    // value is null — first date pick, no time set yet
    priv(component).onDateChange(new Date(Date.UTC(2026, 5, 13)));

    // value should be 2026-06-13T00:00:00Z (default time = midnight UTC)
    expect(component.value()).toBe('2026-06-13T00:00:00Z');
  });

  it('onDateChange uses UTC date getters (no local-timezone drift)', () => {
    // 2026-06-13T23:30:00Z is Jun 13 UTC but Jun 14 in UTC+2.
    // The UTC adapter encodes the picked day as UTC midnight.
    componentRef.setInput('value', '2026-06-13T23:30:00Z');
    fixture.detectChanges();

    const pickerDate = priv(component).valueAsDate() as Date;
    expect(pickerDate.getUTCDate()).toBe(13);

    priv(component).onDateChange(pickerDate);

    // Result must start with 2026-06-13, not 2026-06-14
    expect((component.value() as string).startsWith('2026-06-13')).toBe(true);
  });

  // ─── onTimeChange: time portion changes ──────────────────────────────────

  it('onTimeChange does nothing when value (date portion) is null', () => {
    // No date picked yet — time input should be disabled, but guard anyway
    componentRef.setInput('value', null);
    fixture.detectChanges();

    priv(component).onTimeChange('10:30:00');

    expect(component.value()).toBeNull();
  });

  it('onTimeChange updates the time suffix while keeping the date prefix', () => {
    componentRef.setInput('value', '2026-06-13T10:00:00Z');
    fixture.detectChanges();

    priv(component).onTimeChange('14:30:45');

    expect(component.value()).toBe('2026-06-13T14:30:45Z');
  });

  it('onTimeChange pads partial time input to HH:mm:ss', () => {
    // Native <input type="time"> emits HH:mm when step is not set,
    // but step="1" makes it emit HH:mm:ss. Guard: if only HH:mm arrives
    // pad seconds to :00.
    componentRef.setInput('value', '2026-06-13T10:00:00Z');
    fixture.detectChanges();

    priv(component).onTimeChange('09:15');

    const result = component.value() as string;
    expect(result).toBe('2026-06-13T09:15:00Z');
  });

  it('onTimeChange with empty string keeps a valid ISO using 00:00:00 (not Invalid Date)', () => {
    // When the user CLEARS the enabled time input, browsers emit '' as the value.
    // The model must keep a valid ISO string (YYYY-MM-DDT00:00:00Z) instead of
    // producing the malformed YYYY-MM-DDTZ that causes `new Date(value)` → Invalid Date.
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    fixture.detectChanges();

    priv(component).onTimeChange('');

    const result = component.value() as string;
    expect(result).toBe('2026-06-13T00:00:00Z');
    expect(new Date(result).getTime()).not.toBeNaN();
  });

  // ─── ISO round-trip: full datetime (UTC correctness) ─────────────────────

  it('full ISO round-trip identity: set then pick same date+time → identical string', () => {
    const iso = '2026-06-13T14:30:00Z';
    componentRef.setInput('value', iso);
    fixture.detectChanges();

    // Simulate: picker shows the same date → no change, time stays
    const pickerDate = priv(component).valueAsDate() as Date;
    priv(component).onDateChange(pickerDate);

    expect(component.value()).toBe(iso);
  });

  it('null handling: date then time → full ISO string', () => {
    // 1. Pick a date (value starts as null)
    priv(component).onDateChange(new Date(Date.UTC(2026, 5, 13)));
    expect(component.value()).toBe('2026-06-13T00:00:00Z');

    // 2. Pick a time
    priv(component).onTimeChange('09:00:00');
    expect(component.value()).toBe('2026-06-13T09:00:00Z');
  });

  // ─── Disabled state: time input disabled until date is picked ────────────

  it('timeInputDisabled() is true when value is null and disabled is false', () => {
    componentRef.setInput('value', null);
    componentRef.setInput('disabled', false);
    fixture.detectChanges();

    expect(priv(component).timeInputDisabled()).toBe(true);
  });

  it('timeInputDisabled() is true when component is disabled (even with a value)', () => {
    componentRef.setInput('value', '2026-06-13T10:00:00Z');
    componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(priv(component).timeInputDisabled()).toBe(true);
  });

  it('timeInputDisabled() is false when value is set and component is not disabled', () => {
    componentRef.setInput('value', '2026-06-13T10:00:00Z');
    componentRef.setInput('disabled', false);
    fixture.detectChanges();

    expect(priv(component).timeInputDisabled()).toBe(false);
  });
});
