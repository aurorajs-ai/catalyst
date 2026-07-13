import { Directive, ElementRef, forwardRef, inject, Renderer2 } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';

/**
 * Parses the raw string value of a kilograms `<input>` into whole grams
 * (what the FormControl and backend store). Rounds to the nearest gram to
 * avoid float artefacts (e.g. `0.1 * 1000 === 100.00000000000001`).
 * Returns `null` for an empty or non-numeric value.
 */
export function kilogramsInputValueToGrams(value: string): number | null {
  if (value === '' || value == null) return null;
  const kg = Number(value);
  if (Number.isNaN(kg)) return null;
  return Math.round(kg * 1000);
}

/** Converts grams (FormControl value) into the kilograms string the input displays. */
export function gramsToKilogramsInputValue(grams: number | null | undefined): string {
  return grams == null || Number.isNaN(grams) ? '' : String(grams / 1000);
}

/**
 * Auto-converts kilograms (what the user types, with decimals) to grams
 * (what the FormControl and backend store, as integer).
 *
 *   <input type="number" step="0.001" formControlName="targetWeight" auKilogramsInput />
 *
 * The FormControl value stays in grams (int); the input displays kilograms.
 * Keeps decimals in the presentation layer only — domain/API stay in grams.
 */
@Directive({
  selector: 'input[auKilogramsInput]',
  host: {
    '(input)': 'handleInput($event)',
    '(blur)': 'handleBlur()',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => KilogramsInputDirective),
      multi: true,
    },
  ],
})
export class KilogramsInputDirective implements ControlValueAccessor {
  private readonly el = inject(ElementRef<HTMLInputElement>);
  private readonly renderer = inject(Renderer2);

  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(grams: number | null | undefined): void {
    this.renderer.setProperty(this.el.nativeElement, 'value', gramsToKilogramsInputValue(grams));
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.renderer.setProperty(this.el.nativeElement, 'disabled', isDisabled);
  }

  protected handleInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.onChange(kilogramsInputValueToGrams(value));
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
