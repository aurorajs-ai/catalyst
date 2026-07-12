/**
 * `DebtTrafficLight` — 3-dot light + double yardstick (spec `report-verdict-header`,
 * "DebtTrafficLight classifies from the backed ratios with a double yardstick"; design.md Decision
 * 3). `debtEquity`/`interestCoverage` always render "sin dato" — the engine persists them `null`
 * today (design.md technical check 4).
 */
import { Component, computed, input } from '@angular/core';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { TraceableNumber } from '../traceable-number/traceable-number.component';
import {
  deriveDebtTrafficLight,
  type DebtAbsoluteLevel,
  type DebtRelativePosition,
} from './debt.derive';

/** Exported for reuse by cells rendering the same dot outside this component (triage pre-screen). */
export const LEVEL_DOT_CLASS: Record<DebtAbsoluteLevel, string> = {
  low: 'bg-success',
  normal: 'bg-success/60',
  elevated: 'bg-warning',
  high: 'bg-destructive',
  unknown: 'bg-muted',
};

export const DEFAULT_DEBT_LEVEL_LABELS: Record<DebtAbsoluteLevel, string> = {
  low: 'Baja',
  normal: 'Normal',
  elevated: 'Elevada',
  high: 'Alto riesgo',
  unknown: 'Sin dato',
};

export const DEFAULT_DEBT_RELATIVE_LABELS: Record<DebtRelativePosition, string> = {
  above: 'por encima de peers',
  below: 'por debajo de peers',
  inline: 'en línea con peers',
  unknown: 'sin referencia de peers',
};

@Component({
  selector: 'au-debt-traffic-light',
  imports: [NullableValue, TraceableNumber],
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-2">
      <span
        class="size-3 rounded-full"
        [class]="LEVEL_DOT_CLASS[classification().level]"
      ></span>
      <span class="text-sm">{{ levelLabel() }}</span>
      <span class="text-muted-foreground text-xs">({{ relativeLabel() }})</span>
    </div>

    <dl class="mt-3 grid grid-cols-1 gap-1.5 text-xs">
      <div class="flex items-center justify-between">
        <dt class="text-muted-foreground">{{ netDebtEbitdaLabel() }}</dt>
        <dd>
          <au-traceable-number
            [value]="netDebtEbitda()"
            [source]="source()"
            [timestamp]="timestamp()"
            suffix="x"
            [noDataLabel]="noDataLabel()"
          />
        </dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-muted-foreground">{{ debtEquityLabel() }}</dt>
        <dd>
          <au-nullable-value
            [value]="debtEquity()"
            [noDataLabel]="noDataLabel()"
          />
        </dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-muted-foreground">{{ interestCoverageLabel() }}</dt>
        <dd>
          <au-nullable-value
            [value]="interestCoverage()"
            [noDataLabel]="noDataLabel()"
          />
        </dd>
      </div>
    </dl>
  `,
})
export class DebtTrafficLight {
  readonly netDebtEbitda = input<number | null>(null);
  readonly peerMedianNetDebtEbitda = input<number | null>(null);
  /** The engine persists these `null` today (design.md technical check 4) — always "sin dato". */
  readonly debtEquity = input<number | null>(null);
  readonly interestCoverage = input<number | null>(null);
  readonly source = input('FMP');
  readonly timestamp = input<string | null>(null);

  readonly netDebtEbitdaLabel = input('Deuda neta/EBITDA');
  readonly debtEquityLabel = input('Deuda/Patrimonio');
  readonly interestCoverageLabel = input('Cobertura de intereses');
  readonly noDataLabel = input('— sin dato');
  readonly levelLabels = input<Record<DebtAbsoluteLevel, string>>(DEFAULT_DEBT_LEVEL_LABELS);
  readonly relativeLabels =
    input<Record<DebtRelativePosition, string>>(DEFAULT_DEBT_RELATIVE_LABELS);

  protected readonly LEVEL_DOT_CLASS = LEVEL_DOT_CLASS;

  protected readonly classification = computed(() =>
    deriveDebtTrafficLight(this.netDebtEbitda(), this.peerMedianNetDebtEbitda()),
  );

  protected readonly levelLabel = computed(() => this.levelLabels()[this.classification().level]);

  protected readonly relativeLabel = computed(
    () => this.relativeLabels()[this.classification().relative],
  );
}
