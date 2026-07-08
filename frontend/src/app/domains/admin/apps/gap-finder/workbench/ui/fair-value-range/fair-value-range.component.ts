/**
 * `FairValueRange` — bear/base/bull track + upside row (spec `report-verdict-header`,
 * "FairValueRange positions bear/base/bull and current price on a track"; design.md Decision 3).
 * The positioning/upside math is delegated to the pure, tested `fair-value.derive.ts` functions —
 * this component only renders their output. A degraded (`fairValueBase === null`) range renders the
 * "sin dato" state instead of dots at fabricated positions. A single gated leg (typically bull,
 * gated by the engine's ROIC/CAGR quality check — the MAJORITY path) still renders the track and the
 * other legs normally; only that leg's own dot and upside figure fall back to "sin dato" / "no
 * aplica" instead of hiding the whole panel.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsNumber } from '../nullable-value/es-number-format';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { deriveAbsoluteValueRow, deriveFairValuePositions, deriveUpsideRow } from './fair-value.derive';

@Component({
  selector: 'au-fair-value-range',
  imports: [NullableValue],
  host: { class: 'block' },
  template: `
    <p
      class="mb-3 text-center text-2xl font-bold"
      [title]="currentPriceLabel()"
    >
      {{ priceDisplay() }}
    </p>

    @if (positions().noData) {
      <div class="border-muted text-muted-foreground rounded-md border border-dashed p-3 text-xs">
        {{ noDataMessage() }}
      </div>
    } @else {
      <div class="relative h-2 rounded-full bg-gradient-to-r from-destructive/40 via-muted to-success/40">
        <div
          class="bg-primary absolute top-1/2 h-4 w-0.5 -translate-y-1/2"
          [style.left.%]="positions().pricePercent"
          [title]="currentPriceLabel() + ': ' + priceDisplay()"
        ></div>
        @if (positions().bearPercent !== null) {
          <div
            class="border-destructive absolute top-1/2 size-2.5 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 bg-background"
            [style.left.%]="positions().bearPercent"
            [title]="bearLabel()"
          ></div>
        }
        <div
          class="border-foreground absolute top-1/2 size-2.5 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 bg-background"
          [style.left.%]="positions().basePercent"
          [title]="baseLabel()"
        ></div>
        @if (positions().bullPercent !== null) {
          <div
            class="border-success absolute top-1/2 size-2.5 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 bg-background"
            [style.left.%]="positions().bullPercent"
            [title]="bullLabel()"
          ></div>
        }
      </div>

      <dl class="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div>
          <dd class="font-mono text-sm font-semibold">
            <au-nullable-value
              [value]="absoluteRow().bearValue"
              [digits]="2"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
          <dt class="text-muted-foreground mt-1">{{ bearLabel() }}</dt>
          <dd class="font-mono">
            <au-nullable-value
              [value]="upsideRow().bearPct"
              [digits]="1"
              suffix="%"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
        </div>
        <div>
          <dd class="font-mono text-sm font-semibold">
            <au-nullable-value
              [value]="absoluteRow().baseValue"
              [digits]="2"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
          <dt class="text-muted-foreground mt-1">{{ baseLabel() }}</dt>
          <dd class="font-mono">
            <au-nullable-value
              [value]="upsideRow().basePct"
              [digits]="1"
              suffix="%"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
        </div>
        <div>
          <dd class="font-mono text-sm font-semibold">
            <au-nullable-value
              [value]="absoluteRow().bullValue"
              [digits]="2"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
          <dt class="text-muted-foreground mt-1">{{ bullLabel() }}</dt>
          <dd class="font-mono">
            <au-nullable-value
              [value]="upsideRow().bullPct"
              [digits]="1"
              suffix="%"
              [noDataLabel]="noDataLabel()"
            />
          </dd>
        </div>
      </dl>
      <p class="text-muted-foreground mt-2 text-center text-xs">{{ currency() }}</p>
    }
  `,
})
export class FairValueRange {
  readonly low = input<number | null>(null);
  readonly base = input<number | null>(null);
  readonly high = input<number | null>(null);
  readonly price = input<number | null>(null);
  readonly upsideBasePct = input<number | null>(null);
  readonly currency = input<string | null>(null);

  readonly bearLabel = input('Bear');
  readonly baseLabel = input('Base');
  readonly bullLabel = input('Bull');
  readonly currentPriceLabel = input('Precio actual');
  readonly noDataLabel = input('— sin dato');
  readonly noDataMessage = input('Rango de valor razonable no disponible para este estudio.');

  protected readonly positions = computed(() =>
    deriveFairValuePositions({
      low: this.low(),
      base: this.base(),
      high: this.high(),
      price: this.price(),
    }),
  );

  protected readonly upsideRow = computed(() =>
    deriveUpsideRow({
      low: this.low(),
      base: this.base(),
      high: this.high(),
      price: this.price(),
      upsideBasePct: this.upsideBasePct(),
    }),
  );

  protected readonly absoluteRow = computed(() =>
    deriveAbsoluteValueRow({ low: this.low(), base: this.base(), high: this.high() }),
  );

  // The current price rendered prominently above the track (design capture `03-v3-informe.png`:
  // "39,85 €") — `price` is NOT NULL on a real study, but `noDataLabel()` covers the defensive
  // null case the same way the rest of this component does.
  protected readonly priceDisplay = computed(() => {
    const price = this.price();
    if (price === null) return this.noDataLabel();
    const currency = this.currency();
    return `${formatEsNumber(price, 2)}${currency ? ` ${currency}` : ''}`;
  });
}
