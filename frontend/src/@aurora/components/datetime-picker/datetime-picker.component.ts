import { Component, computed, input, model } from '@angular/core';
import { provideUtcDateAdapter } from '@spartan-ng/brain/date-time';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { formatUtcDate } from '../date-picker/format-utc-date';
import { utcDatePrefix } from '../date-picker/utc-date-prefix';

/**
 * Date-time field for Angular 22 Signal Forms. Composes Spartan's
 * `hlm-date-picker` (calendar date) with a native `<input type="time"
 * step="1">` (HH:mm:ss) into a single component that exposes `value` as a
 * `model()` carrying a full ISO 8601 datetime string `YYYY-MM-DDTHH:mm:ssZ`.
 *
 * **Contract**
 * - `value`: `model<string | null>(null)` — satisfies the structural
 *   `FormValueControl<string | null>` so it binds via `[formField]` in
 *   Signal Forms without a CVA wrapper.
 * - The date adapter (`provideUtcDateAdapter()`) is provided locally so the
 *   calendar operates entirely in the UTC frame — no local-timezone drift.
 * - The time input is disabled until a date is picked (`timeInputDisabled()`).
 * - When a date is picked without a prior time, midnight UTC (`T00:00:00Z`) is
 *   used as the default time suffix.
 *
 * **UTC correctness**
 * `utcDatePrefix()` builds the date part from UTC getters (same helper used by
 * `au-date-picker`). The time part is extracted from the ISO string directly —
 * always in UTC notation because the model is always `YYYY-MM-DDTHH:mm:ssZ`.
 *
 * **No placeholder, full-width trigger.** The trigger projects no text: the
 * field's `<label for>` (wired through `inputId`) already states what the box
 * does, and a hard-coded placeholder needs a translation key of its own. The
 * `w-full` class is required because Spartan renders `hlm-popover` and
 * `hlm-date-picker-trigger` as inline hosts, so the `inline-flex` button would
 * otherwise shrink to its content instead of filling the field.
 *
 * **Display format.** The trigger renders the picked day as `DD-MM-YYYY` via
 * `formatUtcDate`, replacing Spartan's default `toDateString()` output
 * (`Tue Aug 04 2026`).
 *
 * @example
 * <au-datetime-picker inputId="expiresAt" [formField]="form.expiresAt" />
 */
@Component({
  selector: 'au-datetime-picker',
  imports: [HlmDatePickerImports, HlmInputImports],
  providers: [provideUtcDateAdapter()],
  host: { class: 'block' },
  template: `
    <div class="flex flex-col gap-2">
      <hlm-date-picker
        [date]="valueAsDate()"
        [disabled]="disabled()"
        [formatDate]="formatDate"
        (dateChange)="onDateChange($event)"
      >
        <hlm-date-picker-trigger
          class="w-full font-normal"
          [buttonId]="inputId()"
        />
      </hlm-date-picker>

      <input
        type="time"
        [attr.aria-label]="inputId() ? inputId() + '-time' : 'time'"
        [value]="timeString()"
        [disabled]="timeInputDisabled()"
        hlmInput
        step="1"
        (input)="onTimeChange($any($event.target).value)"
      />
    </div>
  `,
})
export class DateTimePicker {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]`.
  readonly value = model<string | null>(null);
  readonly inputId = input<string>('');
  readonly disabled = input<boolean>(false);

  /** Aliased as a class member because a template cannot reference a module-scope function. */
  protected readonly formatDate = formatUtcDate;

  /**
   * Derived `Date` for the calendar picker's `[date]` input. Parses the date
   * portion of the ISO string; returns `undefined` when value is null so the
   * picker shows no selection.
   */
  protected readonly valueAsDate = computed<Date | undefined>(() => {
    const iso = this.value();
    if (!iso) return undefined;

    const date = new Date(iso);
    return isNaN(date.getTime()) ? undefined : date;
  });

  /**
   * Derived time string `HH:mm:ss` for the native time input's `[value]`.
   * Returns `''` when value is null (no date picked yet).
   *
   * The model is always `YYYY-MM-DDTHH:mm:ssZ` so the time portion lives at
   * characters 11–19 of the ISO string.
   */
  protected readonly timeString = computed<string>(() => {
    const iso = this.value();
    if (!iso) return '';

    // ISO: 2026-06-13T14:30:45Z → slice(11, 19) → '14:30:45'
    const tIndex = iso.indexOf('T');
    if (tIndex === -1) return '';
    return iso.slice(tIndex + 1, tIndex + 9);
  });

  /**
   * Whether the time input should be disabled. Disabled when:
   * - The component itself is disabled (`disabled()` is true), OR
   * - No date has been picked yet (`value()` is null).
   *
   * This prevents the user from entering a time before selecting a date.
   */
  protected readonly timeInputDisabled = computed<boolean>(
    () => this.disabled() || !this.valueAsDate(),
  );

  /**
   * Called when the calendar picker emits a new date (or `undefined` when the
   * selection is cleared). Combines the new UTC date prefix with the existing
   * time suffix (defaulting to `T00:00:00Z` when no time was set).
   */
  protected onDateChange(date: Date | null | undefined): void {
    if (!date) {
      this.value.set(null);
      return;
    }

    const pickedDatePrefix = utcDatePrefix(date);
    const currentValue = this.value();

    // Extract the existing time suffix or fall back to midnight UTC.
    const tIndex = currentValue?.indexOf('T') ?? -1;
    const timeSuffix =
      currentValue !== null && tIndex !== -1
        ? currentValue.slice(tIndex) // e.g. 'T15:30:45Z'
        : 'T00:00:00Z';

    this.value.set(`${pickedDatePrefix}${timeSuffix}`);
  }

  /**
   * Called on `(input)` of the native time element. Updates only the time
   * portion of the model while preserving the date prefix.
   *
   * Does nothing when no date has been picked yet (guards against the disabled
   * state being bypassed programmatically).
   *
   * Pads partial HH:mm input (emitted by browsers that ignore `step="1"`) to
   * HH:mm:ss by appending `:00`.
   *
   * @param timeValue The raw value from `event.target.value`, e.g. `'14:30:45'`
   *   or `'09:15'` from browsers that strip the seconds portion.
   */
  protected onTimeChange(timeValue: string): void {
    const currentValue = this.value();
    if (!currentValue) return; // no date picked — guard

    // When the user clears the time input, browsers emit '' as the value.
    // Treat an empty time as midnight UTC so the model stays a valid ISO string
    // (YYYY-MM-DDT00:00:00Z) rather than the malformed YYYY-MM-DDTZ.
    const safeTimeValue = timeValue === '' ? '00:00:00' : timeValue;

    // Pad HH:mm → HH:mm:ss
    const normalized = safeTimeValue.length === 5 ? `${safeTimeValue}:00` : safeTimeValue;

    const tIndex = currentValue.indexOf('T');
    const datePrefix = tIndex !== -1 ? currentValue.slice(0, tIndex) : currentValue;

    this.value.set(`${datePrefix}T${normalized}Z`);
  }
}
