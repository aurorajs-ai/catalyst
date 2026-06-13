import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';

/**
 * Date field for Angular 22 Signal Forms. Spartan's `hlm-date-picker` is a
 * `ControlValueAccessor` (it exposes `date`/`dateChange`, not a writable `value`
 * model), so it cannot bind via `[formField]` directly. This thin wrapper
 * exposes `value` as a `model()` — satisfying the structural
 * `FormValueControl<string | null>` — and bridges it to the picker's `date`
 * input / `dateChange` output, keeping the existing value shape (the GraphQL
 * scalar) untouched.
 *
 * @example
 * <au-date-field inputId="expiresAt" [triggerLabel]="t('SelectDate')" [formField]="form.expiresAt" />
 */
@Component({
  selector: 'au-date-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmDatePickerImports],
  host: { class: 'block' },
  template: `
    <hlm-date-picker
      [date]="value()"
      [disabled]="disabled()"
      (dateChange)="value.set($event ?? null)"
    >
      <hlm-date-picker-trigger [buttonId]="inputId()">
        {{ triggerLabel() }}
      </hlm-date-picker-trigger>
    </hlm-date-picker>
  `,
})
export class DateField {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]`.
  readonly value = model<string | null>(null);
  readonly inputId = input<string>('');
  readonly triggerLabel = input<string>('Select date');
  readonly disabled = input<boolean>(false);
}
