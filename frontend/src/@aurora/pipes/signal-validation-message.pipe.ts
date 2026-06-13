import { inject, Pipe, type PipeTransform } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';
import { TranslocoService } from '@jsverse/transloco';
import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';

/** Loose structural shape — for unit-test fixtures and dynamic param access. */
interface LooseValidationError {
  kind: string;
  [key: string]: unknown;
}

/**
 * A Signal Forms (`@angular/forms/signals`) validation error: a `kind` (the
 * validator that failed, e.g. `'required'`, `'maxLength'`) plus its payload
 * (e.g. `maxLength: 64`).
 *
 * A UNION on purpose. `ValidationError.WithFieldTree` is what `field().errors()`
 * yields in form templates — a SEALED type with no index signature. A type
 * without its own index signature is NOT assignable to a loose
 * `{ [key: string]: unknown }` (even when every property would satisfy
 * `unknown`), so a loose supertype alone breaks the template type-check;
 * `WithFieldTree` alone breaks the unit tests (plain `{ kind, maxLength }`
 * fixtures don't satisfy the sealed shape). The union accepts both. `message`
 * is read through a local `as { message?: string }` cast (Signal Forms types it
 * `string | LogicFn<…>`, not assignable to a narrow `string`).
 */
export type SignalFormValidationError = ValidationError.WithFieldTree | LooseValidationError;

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

  // Cache fields — mirrors the memoization in ValidationMessagePipe.
  // Cache key: (error object reference, active language, resolved params signature).
  // The params signature detects mutations on the same error object reference
  // (e.g. a dynamically-updated maxLength) that would produce a stale message
  // if only the reference and language were compared.
  private lastError: SignalFormValidationError | null = null;
  private lastLang = '';
  private lastParamsSig = '';
  private lastMessage = '';

  transform(error: SignalFormValidationError | null | undefined): string {
    if (!error) {
      this.lastError = null;
      this.lastLang = '';
      this.lastParamsSig = '';
      this.lastMessage = '';
      return '';
    }

    const lang = this.transloco.getActiveLang();
    const rule = this.rules[error.kind];

    // params() and JSON.stringify() can both throw for custom validators
    // (e.g. BigInt values or circular references passed via provideValidationMessages).
    // A throw here would propagate into Angular change detection and crash the view.
    // Fall back to a reference-only sentinel so the cache still invalidates on
    // new error objects; the translate() call below will still resolve the message.
    let params: Record<string, unknown>;
    let paramsSig: string;
    try {
      params = rule?.params ? rule.params(error) : {};
      paramsSig = JSON.stringify(params);
    } catch {
      params = {};
      paramsSig = `__unserializable__${String(error)}`;
    }

    if (error === this.lastError && lang === this.lastLang && paramsSig === this.lastParamsSig) {
      return this.lastMessage;
    }

    const message: string = rule
      ? (this.transloco.translate(rule.key, params) ?? '')
      : ((error as { message?: string }).message ??
        this.transloco.translate('Validations.Default') ??
        '');

    // Assign cache fields ONLY after translate() succeeds — avoids poisoning
    // the cache if translate() throws for any reason.
    this.lastError = error;
    this.lastLang = lang;
    this.lastParamsSig = paramsSig;
    this.lastMessage = message;

    return this.lastMessage;
  }
}
