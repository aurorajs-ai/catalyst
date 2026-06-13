import { inject, Pipe, type PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';

/**
 * A Signal Forms (`@angular/forms/signals`) validation error. Carries a `kind`
 * (the validator that failed, e.g. `'required'`, `'maxLength'`) plus the
 * validator-specific payload (e.g. `maxLength: 64`) and an optional schema
 * `message`.
 */
export interface SignalFormValidationError {
  kind: string;
  message?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Impure pipe that resolves a single Signal Forms validation error to a
 * translated message, reusing the same `VALIDATION_MESSAGE_RULES` as the
 * classic {@link ValidationMessagePipe}. The schema declares only the rules
 * (no message); the message is keyed off `error.kind` and translated via
 * transloco — so i18n stays in one place and stays reactive to language change.
 *
 * Falls back to the schema-provided `error.message` (if any), then to the
 * generic `Validations.Default` key.
 *
 * @example
 * ```html
 * @for (error of form.name().errors(); track error.kind) {
 *   <hlm-field-error [validator]="error.kind">{{ error | signalValidationMessage }}</hlm-field-error>
 * }
 * ```
 */
@Pipe({ name: 'signalValidationMessage', pure: false })
export class SignalValidationMessagePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);
  private readonly rules = inject(VALIDATION_MESSAGE_RULES);

  transform(error: SignalFormValidationError | null | undefined): string {
    if (!error) return '';

    const rule = this.rules[error.kind];
    if (!rule) {
      return error.message ?? this.transloco.translate('Validations.Default');
    }

    const params = rule.params ? rule.params(error) : {};
    return this.transloco.translate(rule.key, params);
  }
}
