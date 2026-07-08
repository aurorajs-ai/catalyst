/**
 * `TraceableNumber` — LIGHT version (design.md Decision 3, "TraceableNumber (light)"): a dotted
 * underline + `hlm-tooltip` naming the source and timestamp behind a backed number. Click
 * drill-down is explicitly DEFERRED (proposal.md "Out of scope") — this is presentation only.
 *
 * Wraps `NullableValue` when the value is `null`, so every consumer (margin-of-safety, debt ratio,
 * fair-value legs) gets the "— sin dato" chip for free instead of a dotted-underlined "null".
 */
import { Component, computed, input } from '@angular/core';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { formatEsNumber } from '../nullable-value/es-number-format';
import { formatEsTimestamp } from '../nullable-value/es-timestamp-format';
import { NullableValue } from '../nullable-value/nullable-value.component';

@Component({
  selector: 'au-traceable-number',
  imports: [NullableValue, HlmTooltipImports],
  host: { class: 'inline-flex' },
  template: `
    @if (value() === null) {
      <au-nullable-value
        [value]="null"
        [noDataLabel]="noDataLabel()"
      />
    } @else {
      <span
        class="decoration-muted-foreground/70 cursor-help font-mono underline decoration-dotted underline-offset-4"
        [hlmTooltip]="tooltipText()"
        position="top"
        tabindex="0"
        role="note"
        [attr.aria-label]="ariaLabel()"
      >
        {{ formatted() }}
      </span>
    }
  `,
})
export class TraceableNumber {
  readonly value = input.required<number | null>();
  readonly source = input('FMP');
  /** ISO timestamp; formatted es-ES `dd/mm HH:mm` for the tooltip (`null` renders no timestamp). */
  readonly timestamp = input<string | null>(null);
  readonly digits = input<number>(1);
  readonly suffix = input<string>('');
  readonly noDataLabel = input('— sin dato');

  protected readonly formatted = computed(() => {
    const value = this.value();
    if (value === null) return '';
    return `${formatEsNumber(value, this.digits())}${this.suffix()}`;
  });

  protected readonly tooltipText = computed(() => {
    const timestamp = formatEsTimestamp(this.timestamp());
    return timestamp === null ? this.source() : `${this.source()} · ${timestamp}`;
  });

  /**
   * Accessible name — leads with the VALUE (the datum this component exists to show), then the
   * provenance. `aria-label` wins over element contents in the ACCNAME algorithm, so it MUST carry
   * the number or a screen-reader user hears only the source on focus.
   */
  protected readonly ariaLabel = computed(() => `${this.formatted()} — ${this.tooltipText()}`);
}
