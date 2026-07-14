/**
 * `HitRateSummary` — hit-rate por cubo del baremo (design D7, handoff §V6): 5 microbarras (una por
 * `study.verdict`) con % y n. Color por umbral: ≥60 verde, ≥50 chart-2, <50 ámbar
 * (`deriveHitRateTone`, pure). Un cubo con `n: 0` renderiza el chip sin-dato, nunca un 0%
 * fabricado. Dumb renderer — no data-access.
 */
import { Component, computed, input } from '@angular/core';
import type { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { deriveHitRateTone, type HitRateTone } from './postmortem.derive';

export interface HitRateBucketVm {
  verdict: GapFinderStudyVerdictEnum;
  rate: number | null;
  n: number;
}

interface HitRateRow extends HitRateBucketVm {
  tone: HitRateTone | null;
  widthPercent: number;
}

const TONE_BG_CLASS: Record<HitRateTone, string> = {
  success: 'bg-success',
  'chart-2': 'bg-chart-2',
  warning: 'bg-warning',
};

@Component({
  selector: 'au-hit-rate-summary',
  imports: [NullableValue],
  template: `
    <ul class="space-y-2">
      @for (row of rows(); track row.verdict) {
        <li class="flex items-center gap-3">
          <span class="text-muted-foreground w-32 shrink-0 truncate text-xs">
            {{ verdictLabels()[row.verdict] ?? row.verdict }}
          </span>
          <div class="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            @if (row.tone !== null) {
              <div
                [attr.data-testid]="'hit-rate-bar-' + row.verdict"
                class="h-full rounded-full"
                [style.width.%]="row.widthPercent"
                [class]="TONE_BG_CLASS[row.tone]"
              ></div>
            }
          </div>
          <span class="w-14 shrink-0 text-right font-mono text-xs">
            <au-nullable-value
              [value]="row.rate"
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
export class HitRateSummary {
  readonly buckets = input.required<HitRateBucketVm[]>();

  readonly verdictLabels = input<Partial<Record<GapFinderStudyVerdictEnum, string>>>({});
  readonly noDataLabel = input('— sin dato');

  protected readonly formatEsNumber = formatEsNumber;
  protected readonly TONE_BG_CLASS = TONE_BG_CLASS;

  protected readonly rows = computed<HitRateRow[]>(() =>
    this.buckets().map((bucket) => ({
      ...bucket,
      tone: deriveHitRateTone(bucket.rate),
      widthPercent: bucket.rate === null ? 0 : Math.min(100, bucket.rate),
    })),
  );
}
