/**
 * Interest-range (mín–máx) input for the Esperar VALUATION branch (design D7). Dumb and fully
 * controlled: the OWNER (DecisionFlow) holds the values and receives every change; this component
 * only renders the pair of number inputs and the low<high validation hint.
 */
import { Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';

export interface InterestRange {
  readonly low: number | null;
  readonly high: number | null;
}

@Component({
  selector: 'au-interest-range-input',
  imports: [TranslocoDirective, HlmInputImports, HlmLabelImports],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <div *transloco="let t; scope: 'gap-finder'">
      <div class="grid grid-cols-2 gap-3">
        <div class="grid gap-1.5">
          <label
            hlmLabel
            for="interest-range-low"
          >
            {{ t('gap-finder.decisions.RangeLow') }}
          </label>
          <input
            id="interest-range-low"
            type="number"
            class="font-mono"
            [value]="low() ?? ''"
            hlmInput
            inputmode="decimal"
            min="0"
            step="0.01"
            (input)="onLowInput($event)"
          />
        </div>
        <div class="grid gap-1.5">
          <label
            hlmLabel
            for="interest-range-high"
          >
            {{ t('gap-finder.decisions.RangeHigh') }}
          </label>
          <input
            id="interest-range-high"
            type="number"
            class="font-mono"
            [value]="high() ?? ''"
            hlmInput
            inputmode="decimal"
            min="0"
            step="0.01"
            (input)="onHighInput($event)"
          />
        </div>
      </div>
      @if (showInvalidHint()) {
        <p class="text-destructive mt-1.5 text-xs">
          {{ t('gap-finder.decisions.RangeInvalidHint') }}
        </p>
      }
    </div>
  `,
})
export class InterestRangeInput {
  readonly low = input<number | null>(null);
  readonly high = input<number | null>(null);

  readonly rangeChange = output<InterestRange>();

  protected readonly showInvalidHint = computed(() => {
    const low = this.low();
    const high = this.high();
    return low !== null && high !== null && low >= high;
  });

  protected onLowInput(event: Event): void {
    this.rangeChange.emit({ low: this.parse(event), high: this.high() });
  }

  protected onHighInput(event: Event): void {
    this.rangeChange.emit({ low: this.low(), high: this.parse(event) });
  }

  private parse(event: Event): number | null {
    const raw = (event.target as HTMLInputElement).value;
    if (raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }
}
