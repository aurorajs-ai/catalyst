import { Component, computed, input, model } from '@angular/core';
import { provideUtcDateAdapter } from '@spartan-ng/brain/date-time';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { formatUtcDate } from '../../lib/format-utc-date';
import { utcDatePrefix } from '../../lib/utc-date-prefix';

/**
 * Date field for Angular 22 Signal Forms. Spartan's `hlm-date-picker` is a
 * `ControlValueAccessor` (it exposes `date`/`dateChange`, not a writable `value`
 * model), so it cannot bind via `[formField]` directly. This thin wrapper
 * exposes `value` as a `model()` — satisfying the structural
 * `FormValueControl<string | null>` — and bridges it to the picker's `date`
 * input / `dateChange` output, keeping the existing value shape (the GraphQL
 * ISO date scalar) untouched.
 *
 * **Single UTC frame.** The component provides `BrnUtcDateAdapter` so the
 * picker operates entirely in UTC: its display, navigation, and `dateChange`
 * output all use UTC components. The model's ISO string scalar (date-only
 * `YYYY-MM-DD` or full timestamp `YYYY-MM-DDTHH:mm:ssZ`) is also in UTC, so
 * no local-timezone shift can cause an off-by-one drift between the displayed
 * calendar day and the stored value.
 *
 * The component converts:
 * - Inbound: ISO string → `Date` via `valueAsDate` computed (fed to `[date]`).
 *   `new Date(iso)` correctly places date-only strings at UTC midnight and full
 *   timestamps at their exact instant — both align with the UTC adapter frame.
 * - Outbound: `Date` → ISO string via `onDateChange`, using `utcDatePrefix()`
 *   from the shared helper to build the date prefix from the UTC calendar day
 *   that the UTC adapter encoded. Shape is preserved: date-only inputs stay
 *   date-only; timestamp inputs keep their time suffix.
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
 * **Calendar texts.** The popup calendar takes its weekday names, month names
 * and first day of the week from the app-wide `provideCalendarI18n` (see
 * `app.config.ts`); this component configures none of it.
 *
 * @example
 * <au-date-picker inputId="expiresAt" [formField]="form.expiresAt" />
 */
@Component({
  selector: 'au-date-picker',
  imports: [HlmDatePickerImports],
  providers: [provideUtcDateAdapter()],
  host: { class: 'block' },
  template: `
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
  `,
})
export class DatePicker {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]`.
  readonly value = model<string | null>(null);
  readonly inputId = input<string>('');
  readonly disabled = input<boolean>(false);

  /** Aliased as a class member because a template cannot reference a module-scope function. */
  protected readonly formatDate = formatUtcDate;

  /**
   * Derived `Date` for the picker's `[date]` input. Parses the ISO string from
   * the model; returns `undefined` when value is null so the picker shows no
   * selection.
   *
   * `new Date(iso)` is correct for both shapes in the UTC frame:
   * - Date-only `YYYY-MM-DD` → parsed as UTC midnight (ECMAScript spec).
   *   `BrnUtcDateAdapter` reads UTC components, so June 13 UTC midnight
   *   displays as June 13 in the picker — no off-by-one.
   * - Full timestamp `YYYY-MM-DDTHH:mm:ssZ` → exact UTC instant; the UTC
   *   adapter reads its UTC date components to determine the calendar day.
   */
  protected readonly valueAsDate = computed<Date | undefined>(() => {
    const iso = this.value();
    if (!iso) return undefined;

    const date = new Date(iso);
    return isNaN(date.getTime()) ? undefined : date;
  });

  /**
   * Converts the `Date` emitted by the UTC-frame picker back to an ISO string
   * before storing it in the model. Keeps the model contract exactly
   * `string | null`.
   *
   * Delegates the UTC date-prefix extraction to the shared `utcDatePrefix()`
   * helper so the logic is not duplicated between `au-date-picker` and
   * `au-datetime-picker`.
   *
   * Preserves the original value's **shape**:
   * - Null or date-only input (`YYYY-MM-DD`) → emits `YYYY-MM-DD`.
   * - Full ISO timestamp input (value starts with `YYYY-MM-DDTH...`) →
   *   combines the picked UTC date prefix with the original time suffix
   *   (`currentValue.slice(10)`) so the field keeps its time when only the
   *   date portion is changed by the user.
   * - Non-canonical / unexpected input → falls back to bare `YYYY-MM-DD`
   *   (safe; does NOT blindly slice(10) which would append garbage).
   */
  protected onDateChange(date: Date | null | undefined): void {
    if (!date) {
      this.value.set(null);
      return;
    }

    const pickedDatePrefix = utcDatePrefix(date);

    const currentValue = this.value();
    const isTimestamp = currentValue !== null && /^\d{4}-\d{2}-\d{2}T/.test(currentValue);

    if (isTimestamp) {
      // Preserve the original time suffix (everything after 'YYYY-MM-DD').
      const timeSuffix = currentValue.slice(10);
      this.value.set(`${pickedDatePrefix}${timeSuffix}`);
    } else {
      // Null, date-only, or non-canonical input → emit bare date.
      this.value.set(pickedDatePrefix);
    }
  }
}
