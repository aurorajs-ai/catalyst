import { Component, computed, input, model } from '@angular/core';
import { provideNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { formatLocalDate } from '../../lib/format-local-date';
import { localTimeHhMmSs } from '../../lib/local-time';

/** Whether `value` is an integer in `[0, max]` — a real time-of-day component. */
function inRange(value: number, max: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

/**
 * Date-time field for Angular 22 Signal Forms. Composes Spartan's
 * `hlm-date-picker` (calendar day) with a native `<input type="time" step="1">`
 * (HH:mm:ss) into one component whose `value` is a UTC ISO 8601 string.
 *
 * **Contract**
 * - `value`: `model<string | null>(null)` — satisfies the structural
 *   `FormValueControl<string | null>`, so it binds via `[formField]` without a
 *   `ControlValueAccessor` wrapper.
 * - The time input stays disabled until a day is picked.
 * - Picking a day with no prior time uses local midnight.
 * - `hideTime` removes the time input for fields where only the day matters;
 *   the value is still a full instant.
 *
 * **The model is UTC, the editing surface is local.** A `dateTime` is an
 * INSTANT, so the user reads and edits it on their own clock while the wire
 * value stays UTC — the shape the server stores. The server deliberately
 * applies no timezone of its own, so this conversion belongs here: only the
 * browser knows the viewer's zone.
 *
 * `provideNativeDateAdapter()` is provided locally to make that explicit: the
 * calendar reads and writes LOCAL date components. Every conversion goes
 * through a real `Date` rather than splicing the ISO string, because textual
 * splicing is only correct when both ends are the same frame.
 *
 * **Contrast with `au-date-picker`**, which is UTC end to end. A `type: date`
 * is a calendar day with no instant, so converting it by an offset would move
 * it to the neighbouring day. Do not align the two components.
 *
 * **Known limitation: DST boundaries.** Composing a local wall clock into an
 * instant is ambiguous twice a year. A time inside a spring-forward gap does not
 * exist, and one inside a fall-back overlap denotes two instants; `new Date(y,
 * m, d, h, mi, s)` resolves both however the engine chooses, which need not be
 * what the user meant. Closing this properly requires a timezone-aware library
 * (Luxon, date-fns-tz) rather than the platform `Date`, so it is a deliberate,
 * documented gap. It cannot arise in `au-date-picker`, which has no time and no
 * local frame.
 *
 * **No placeholder, full-width trigger.** The trigger projects no text: the
 * field's `<label>` already names the control, and a hard-coded placeholder
 * needs a translation key of its own. The `w-full` class is required because
 * Spartan renders `hlm-popover` and `hlm-date-picker-trigger` as inline hosts,
 * so the `inline-flex` button would otherwise shrink to its content.
 *
 * **Display format.** The trigger renders the picked day as `DD-MM-YYYY` in the
 * local frame via `formatLocalDate`, replacing Spartan's default
 * `toDateString()` output (`Tue Aug 04 2026`).
 *
 * **Calendar texts.** The popup calendar takes its weekday names, month names
 * and first day of the week from the app-wide `provideCalendarI18n` (see
 * `app.config.ts`); this component configures none of it.
 *
 * @example
 * <au-datetime-picker inputId="expiresAt" [formField]="form.expiresAt" />
 */
@Component({
  selector: 'au-datetime-picker',
  imports: [HlmDatePickerImports, HlmInputImports],
  providers: [provideNativeDateAdapter()],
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

      @if (!hideTime()) {
        <input
          type="time"
          [attr.aria-label]="inputId() ? inputId() + '-time' : 'time'"
          [value]="timeString()"
          [disabled]="timeInputDisabled()"
          hlmInput
          step="1"
          (input)="onTimeChange($any($event.target).value)"
        />
      }
    </div>
  `,
})
export class DateTimePicker {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]`.
  readonly value = model<string | null>(null);
  readonly inputId = input<string>('');
  readonly disabled = input<boolean>(false);

  /**
   * Hides the time input; the model stays an instant. A fresh day is stored as
   * local midnight, and a day change keeps the time the stored instant already
   * carries (e.g. one stamped by the server), even though it is not shown.
   */
  readonly hideTime = input<boolean>(false);

  /** Aliased as a class member because a template cannot reference a module-scope function. */
  protected readonly formatDate = formatLocalDate;

  /**
   * The stored instant as a `Date`, or `undefined` when there is no value so
   * the calendar shows no selection.
   *
   * Any shape the server can serve parses correctly here — a UTC ISO timestamp
   * or the raw Postgres timestamptz text — because both carry an explicit
   * offset.
   */
  protected readonly valueAsDate = computed<Date | undefined>(() => {
    const iso = this.value();
    if (!iso) return undefined;

    const date = new Date(iso);
    return isNaN(date.getTime()) ? undefined : date;
  });

  /**
   * The LOCAL wall-clock time of the stored instant, as `HH:mm:ss` for the time
   * input. Seconds are included because the input declares `step="1"`.
   *
   * Derived from local getters, never sliced out of the ISO string: the string
   * carries UTC, and showing the user UTC while they think in their own zone is
   * the drift this design exists to prevent.
   */
  protected readonly timeString = computed<string>(() => {
    const date = this.valueAsDate();
    return date ? localTimeHhMmSs(date) : '';
  });

  /**
   * Whether the time input is disabled: when the component itself is disabled,
   * or while no day has been picked. Prevents entering a time with no date.
   */
  protected readonly timeInputDisabled = computed<boolean>(
    () => this.disabled() || !this.valueAsDate(),
  );

  /**
   * Called when the calendar emits a day, or `null` when the selection is
   * cleared. The day arrives in LOCAL components (native adapter); it is
   * combined with the local time already held, or local midnight when there is
   * none yet.
   */
  protected onDateChange(date: Date | null | undefined): void {
    if (!date) {
      this.value.set(null);
      return;
    }

    const current = this.valueAsDate();
    this.commit(
      date,
      current?.getHours() ?? 0,
      current?.getMinutes() ?? 0,
      current?.getSeconds() ?? 0,
    );
  }

  /**
   * Called on `(input)` of the native time element. Applies the new local time
   * to the day already held.
   *
   * Does nothing when no day has been picked, guarding against the disabled
   * state being bypassed programmatically. A cleared input (browsers emit `''`)
   * becomes local midnight, and a partial `HH:mm` (browsers that ignore
   * `step="1"`) gains `:00`.
   *
   * Anything outside a real time of day is ignored rather than allowed to
   * corrupt the model. Rejecting only non-numeric input is not enough: `99:99`
   * and `24:00` are numeric, and `new Date(y, m, d, 99, 99)` rolls silently
   * forward — four days, for that example. A conformant `<input type="time">`
   * clamps before emitting, but nothing else on this path does.
   *
   * @param timeValue The raw `event.target.value`, e.g. `'14:30:45'` or `'09:15'`.
   */
  protected onTimeChange(timeValue: string): void {
    const current = this.valueAsDate();
    if (!current) return;

    const [hours, minutes, seconds = 0] = (timeValue === '' ? '00:00:00' : timeValue)
      .split(':')
      .map(Number);

    if (!inRange(hours, 23) || !inRange(minutes, 59) || !inRange(seconds, 59)) return;

    this.commit(current, hours, minutes, seconds);
  }

  /**
   * Writes a local calendar day plus a local time to the model as the UTC
   * instant they denote. The single place the local editing surface crosses back
   * to the UTC wire shape.
   */
  private commit(day: Date, hours: number, minutes: number, seconds: number): void {
    const local = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hours,
      minutes,
      seconds,
      0,
    );
    this.value.set(local.toISOString());
  }
}
