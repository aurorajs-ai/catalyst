import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateTimePicker } from './datetime-picker.component';

/** Access protected/internal members via any-cast — standard Angular test pattern. */
// biome-ignore lint/suspicious/noExplicitAny: test-only access to internals
function priv(component: DateTimePicker): any {
  return component as unknown as Record<string, unknown>;
}

/**
 * The model is a UTC instant while the user edits in their own zone, so every
 * expectation is built with the SAME primitives the component uses
 * (`new Date(y, m, d, …)` for local, `toISOString()` for the wire). That keeps
 * the suite valid in any timezone instead of hard-coding one offset.
 *
 * The local-vs-UTC frame itself is guarded where it can be: `local-time.spec.ts`
 * and `format-local-date.spec.ts` use `Date` stand-ins whose local and UTC
 * getters diverge by construction, because a real `Date` cannot distinguish the
 * two at offset 0 — and CI runs at UTC.
 */
function isoOfLocal(y: number, m: number, d: number, h: number, mi: number, s: number): string {
  return new Date(y, m - 1, d, h, mi, s, 0).toISOString();
}

/** A local calendar day, as the native date adapter hands it to `onDateChange`. */
function localDay(y: number, m: number, d: number): Date {
  return new Date(y, m - 1, d);
}

describe('DateTimePicker', () => {
  let fixture: ComponentFixture<DateTimePicker>;
  let component: DateTimePicker;
  let componentRef: ComponentRef<DateTimePicker>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DateTimePicker] });

    fixture = TestBed.createComponent(DateTimePicker);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    fixture.detectChanges();
  });

  // ─── API surface ──────────────────────────────────────────────────────────

  it('should default value to null', () => {
    expect(component.value()).toBeNull();
  });

  it('should accept a full ISO datetime string via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', '2026-06-13T14:30:45Z');
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBe('2026-06-13T14:30:45Z');
  });

  it('should accept null via setInput without throwing', () => {
    expect(() => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
    }).not.toThrow();
    expect(component.value()).toBeNull();
  });

  // ─── valueAsDate ──────────────────────────────────────────────────────────

  it('valueAsDate() returns undefined when value is null', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();
    expect(priv(component).valueAsDate()).toBeUndefined();
  });

  it('valueAsDate() parses the ISO string to the exact instant', () => {
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    fixture.detectChanges();
    expect((priv(component).valueAsDate() as Date).getTime()).toBe(
      new Date('2026-06-13T14:30:45Z').getTime(),
    );
  });

  it('valueAsDate() accepts the raw Postgres timestamptz text the server serves', () => {
    componentRef.setInput('value', '2026-06-13 14:30:45+00');
    fixture.detectChanges();
    expect((priv(component).valueAsDate() as Date).getTime()).toBe(
      new Date('2026-06-13T14:30:45Z').getTime(),
    );
  });

  // ─── timeString: the LOCAL wall clock, not the UTC substring ──────────────

  it('timeString() returns an empty string when value is null', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();
    expect(priv(component).timeString()).toBe('');
  });

  it('timeString() shows the local wall-clock time of the stored instant', () => {
    const iso = '2026-06-13T14:30:45Z';
    componentRef.setInput('value', iso);
    fixture.detectChanges();

    const local = new Date(iso);
    const expected = [local.getHours(), local.getMinutes(), local.getSeconds()]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
    expect(priv(component).timeString()).toBe(expected);
  });

  it('timeString() renders a local midnight instant as 00:00:00', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 0, 0, 0));
    fixture.detectChanges();
    expect(priv(component).timeString()).toBe('00:00:00');
  });

  // ─── onDateChange ─────────────────────────────────────────────────────────

  it('onDateChange sets null when the selection is cleared', () => {
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    fixture.detectChanges();
    priv(component).onDateChange(null);
    expect(component.value()).toBeNull();
  });

  it('onDateChange stores a string, never a Date', () => {
    priv(component).onDateChange(localDay(2026, 6, 13));
    expect(typeof component.value()).toBe('string');
  });

  it('onDateChange keeps the existing local time on the newly picked day', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 15, 30, 45));
    fixture.detectChanges();

    priv(component).onDateChange(localDay(2026, 7, 20));

    expect(component.value()).toBe(isoOfLocal(2026, 7, 20, 15, 30, 45));
  });

  it('onDateChange uses local midnight when no time was set yet', () => {
    priv(component).onDateChange(localDay(2026, 6, 13));
    expect(component.value()).toBe(isoOfLocal(2026, 6, 13, 0, 0, 0));
  });

  it('onDateChange emits a UTC ISO string, which is what the server stores', () => {
    priv(component).onDateChange(localDay(2026, 6, 13));
    expect(component.value()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  // ─── onTimeChange ─────────────────────────────────────────────────────────

  it('onTimeChange does nothing when no date has been picked', () => {
    componentRef.setInput('value', null);
    fixture.detectChanges();
    priv(component).onTimeChange('14:30:45');
    expect(component.value()).toBeNull();
  });

  it('onTimeChange sets the new local time on the existing local day', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 8, 0, 0));
    fixture.detectChanges();

    priv(component).onTimeChange('18:45:30');

    expect(component.value()).toBe(isoOfLocal(2026, 6, 13, 18, 45, 30));
  });

  it('onTimeChange pads partial HH:mm input to HH:mm:ss', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 8, 0, 0));
    fixture.detectChanges();

    priv(component).onTimeChange('09:15');

    expect(component.value()).toBe(isoOfLocal(2026, 6, 13, 9, 15, 0));
  });

  it('onTimeChange treats a cleared input as local midnight, never an invalid date', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 8, 0, 0));
    fixture.detectChanges();

    priv(component).onTimeChange('');

    expect(component.value()).toBe(isoOfLocal(2026, 6, 13, 0, 0, 0));
    expect(new Date(component.value() as string).getTime()).not.toBeNaN();
  });

  it('onTimeChange ignores a non-numeric time instead of corrupting the model', () => {
    const original = isoOfLocal(2026, 6, 13, 8, 0, 0);
    componentRef.setInput('value', original);
    fixture.detectChanges();

    priv(component).onTimeChange('ab:cd:ef');

    expect(component.value()).toBe(original);
  });

  // An out-of-range value is numeric, so an isNaN-only guard lets it through and
  // `new Date(y, m, d, 99, 99)` rolls silently into another day. A conformant
  // `<input type="time">` clamps before emitting, but nothing else does.
  it('onTimeChange ignores an out-of-range time instead of rolling into another day', () => {
    const original = isoOfLocal(2026, 6, 13, 8, 0, 0);
    componentRef.setInput('value', original);
    fixture.detectChanges();

    priv(component).onTimeChange('99:99:99');

    expect(component.value()).toBe(original);
  });

  it('onTimeChange rejects hour 24, which is not a valid time of day', () => {
    const original = isoOfLocal(2026, 6, 13, 8, 0, 0);
    componentRef.setInput('value', original);
    fixture.detectChanges();

    priv(component).onTimeChange('24:00:00');

    expect(component.value()).toBe(original);
  });

  it('onTimeChange accepts the boundary value 23:59:59', () => {
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 8, 0, 0));
    fixture.detectChanges();

    priv(component).onTimeChange('23:59:59');

    expect(component.value()).toBe(isoOfLocal(2026, 6, 13, 23, 59, 59));
  });

  // ─── Round trip ───────────────────────────────────────────────────────────

  it('round-trips: picking the same day and time reproduces the identical string', () => {
    const iso = isoOfLocal(2026, 6, 13, 14, 30, 45);
    componentRef.setInput('value', iso);
    fixture.detectChanges();

    priv(component).onDateChange(localDay(2026, 6, 13));

    expect(component.value()).toBe(iso);
  });

  it('normalizes the raw Postgres text on the first edit', () => {
    componentRef.setInput('value', '2026-06-13 14:30:45+00');
    fixture.detectChanges();

    const local = new Date('2026-06-13T14:30:45Z');
    priv(component).onDateChange(localDay(local.getFullYear(), local.getMonth() + 1, local.getDate()));

    expect(component.value()).toBe('2026-06-13T14:30:45.000Z');
  });

  // ─── timeInputDisabled ────────────────────────────────────────────────────

  it('timeInputDisabled() is true when value is null and the component is enabled', () => {
    componentRef.setInput('value', null);
    componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(priv(component).timeInputDisabled()).toBe(true);
  });

  it('timeInputDisabled() is true when the component is disabled even with a value', () => {
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(priv(component).timeInputDisabled()).toBe(true);
  });

  it('timeInputDisabled() is false when a value is set and the component is enabled', () => {
    componentRef.setInput('value', '2026-06-13T14:30:45Z');
    componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(priv(component).timeInputDisabled()).toBe(false);
  });

  // ─── hideTime ─────────────────────────────────────────────────────────────

  it('renders the time input by default', () => {
    expect(fixture.nativeElement.querySelector('input[type="time"]')).not.toBeNull();
  });

  it('hideTime removes the time input from the DOM', () => {
    componentRef.setInput('hideTime', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[type="time"]')).toBeNull();
  });

  it('hideTime keeps the hidden time of the stored instant when the day changes', () => {
    componentRef.setInput('hideTime', true);
    componentRef.setInput('value', isoOfLocal(2026, 6, 13, 14, 30, 45));
    fixture.detectChanges();

    priv(component).onDateChange(localDay(2026, 6, 20));

    expect(component.value()).toBe(isoOfLocal(2026, 6, 20, 14, 30, 45));
  });
});
