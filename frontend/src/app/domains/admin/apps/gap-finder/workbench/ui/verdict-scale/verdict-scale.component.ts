/**
 * `VerdictScale` — 5-bar veredicto scale + margin-of-safety row (spec `report-verdict-header`,
 * "VerdictScale renders the 5-level verdict with semantic color"; design.md Decision 3). Dumb by
 * design: all copy is `input()` with Spanish defaults (`WorkbenchPageShell`'s established
 * convention) — the page already wraps everything in its own `*transloco`.
 */
import { Component, computed, input } from '@angular/core';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { TraceableNumber } from '../traceable-number/traceable-number.component';
import { deriveMarginOfSafety } from './margin-of-safety.derive';
import { deriveVerdictScale, type VerdictScaleTone } from './verdict-scale.derive';

export const DEFAULT_VERDICT_LABELS: Record<GapFinderStudyVerdictEnum, string> = {
  [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: 'Muy sobrevalorada',
  [GapFinderStudyVerdictEnum.OVERVALUED]: 'Sobrevalorada',
  [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: 'En su justo precio',
  [GapFinderStudyVerdictEnum.UNDERVALUED]: 'Infravalorada',
  [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: 'Muy infravalorada',
};

const TONE_BAR_CLASS: Record<VerdictScaleTone, string> = {
  destructive: 'bg-destructive',
  success: 'bg-success',
  muted: 'bg-muted',
};

const TONE_TEXT_CLASS: Record<VerdictScaleTone, string> = {
  destructive: 'text-destructive',
  success: 'text-success',
  muted: 'text-muted-foreground',
};

@Component({
  selector: 'au-verdict-scale',
  imports: [TraceableNumber],
  host: { class: 'block' },
  template: `
    <div class="flex h-20 items-end gap-1.5">
      @for (bar of view().bars; track bar.verdict) {
        <div
          class="flex-1 rounded-t-sm transition-all"
          [class]="TONE_BAR_CLASS[bar.tone]"
          [style.height.%]="bar.active ? 100 : 40"
        ></div>
      }
    </div>
    <div class="mt-2 flex items-baseline justify-between">
      <span
        class="text-sm font-semibold"
        [class]="TONE_TEXT_CLASS[view().activeTone]"
      >
        {{ verdictLabel() }}
      </span>
      <span class="text-muted-foreground flex items-center gap-1 text-xs">
        {{ marginOfSafetyLabel() }}
        <au-traceable-number
          [value]="marginOfSafety().value"
          [source]="source()"
          [timestamp]="timestamp()"
          [digits]="1"
          suffix="%"
          [noDataLabel]="noDataLabel()"
        />
      </span>
    </div>
  `,
})
export class VerdictScale {
  readonly verdict = input.required<GapFinderStudyVerdictEnum>();
  readonly upsideBasePct = input<number | null>(null);
  readonly source = input('FMP');
  readonly timestamp = input<string | null>(null);

  // A per-verdict map, not 5 separate inputs — mirrors `WorkbenchPageShell`'s established
  // Spanish-default convention; the page overrides with the translated map when it wraps this
  // component in its own `*transloco`.
  readonly verdictLabels = input<Record<GapFinderStudyVerdictEnum, string>>(DEFAULT_VERDICT_LABELS);
  readonly marginOfSafetyLabel = input('Margen de seguridad');
  readonly noDataLabel = input('— sin dato');

  protected readonly TONE_BAR_CLASS = TONE_BAR_CLASS;
  protected readonly TONE_TEXT_CLASS = TONE_TEXT_CLASS;

  protected readonly view = computed(() => deriveVerdictScale(this.verdict()));
  protected readonly marginOfSafety = computed(() => deriveMarginOfSafety(this.upsideBasePct()));
  protected readonly verdictLabel = computed(() => this.verdictLabels()[this.verdict()]);
}
