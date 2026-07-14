/**
 * `OmissionCostCard` — coste de omisión por categoría de descarte (design D7, handoff §V6):
 * horizontal bars, red = te costó descartar / green = descarte correcto, mono sign+value labels.
 * A category with `n: 0` (no matured 12m review) renders NO bar — the sin-dato chip instead,
 * never a fabricated bar. Dumb renderer — no data-access; `deriveOmissionCostTone` (pure) decides
 * the color.
 */
import { Component, computed, input } from '@angular/core';
import type { GapFinderDecisionDiscardCategoryEnum } from '@src/src/app/aurora.types';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { deriveOmissionCostTone } from './postmortem.derive';

export interface OmissionCostBucketVm {
  discardCategory: GapFinderDecisionDiscardCategoryEnum;
  meanReturnPct: number | null;
  n: number;
}

/** Visual scale cap (%) — bars beyond this still render full-width (clamped, not cropped). */
const BAR_SCALE_MAX_PCT = 30;

interface OmissionCostRow extends OmissionCostBucketVm {
  tone: 'destructive' | 'success' | null;
  widthPercent: number;
}

@Component({
  selector: 'au-omission-cost-card',
  imports: [NullableValue],
  template: `
    <ul class="space-y-2">
      @for (row of rows(); track row.discardCategory) {
        <li class="flex items-center gap-3">
          <span class="text-muted-foreground w-28 shrink-0 truncate text-xs">
            {{ categoryLabels()[row.discardCategory] ?? row.discardCategory }}
          </span>
          <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            @if (row.tone !== null) {
              <div
                [attr.data-testid]="'omission-bar-' + row.discardCategory"
                class="h-full rounded-full"
                [style.width.%]="row.widthPercent"
                [class.bg-destructive]="row.tone === 'destructive'"
                [class.bg-success]="row.tone === 'success'"
              ></div>
            }
          </div>
          <span class="w-16 shrink-0 text-right font-mono text-xs">
            <au-nullable-value
              [value]="row.meanReturnPct"
              [digits]="1"
              [noDataLabel]="noDataLabel()"
              suffix="%"
            />
          </span>
          <span class="text-muted-foreground w-10 shrink-0 text-right font-mono text-xs">
            {{ formatEsNumber(row.n, 0) }}
          </span>
        </li>
      }
    </ul>
  `,
})
export class OmissionCostCard {
  readonly buckets = input.required<OmissionCostBucketVm[]>();

  readonly categoryLabels = input<Partial<Record<GapFinderDecisionDiscardCategoryEnum, string>>>(
    {},
  );
  readonly noDataLabel = input('— sin dato');

  protected readonly formatEsNumber = formatEsNumber;

  protected readonly rows = computed<OmissionCostRow[]>(() =>
    this.buckets().map((bucket) => {
      const tone = deriveOmissionCostTone(bucket.meanReturnPct);
      const widthPercent =
        bucket.meanReturnPct === null
          ? 0
          : Math.min(100, (Math.abs(bucket.meanReturnPct) / BAR_SCALE_MAX_PCT) * 100);

      return { ...bucket, tone, widthPercent };
    }),
  );
}
