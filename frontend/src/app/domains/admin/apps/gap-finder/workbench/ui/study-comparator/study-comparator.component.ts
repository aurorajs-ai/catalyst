/**
 * `StudyComparator` — compares two of a company's studies side by side with a signed Δ column
 * (design.md TC4, tasks.md 2.2). Dumb by design: all copy is `input()` with Spanish defaults
 * (`WorkbenchPageShell`'s established convention) — the page already wraps everything in its own
 * `*transloco`. The Δ math lives in `deriveStudyComparison` (pure, tested); this component only
 * renders it and owns the two `hlm-select`s' selection state.
 *
 * Defaults to the two most recent studies via `twoMostRecentStudies` (pure, tested), which sorts by
 * `studyDate` itself — it does NOT trust `studies` to already arrive in any particular order (mirrors
 * `mapStudyMarkers`'s own defensive sort). Uses `linkedSignal` (not signal+effect, memory
 * `app_form_signalforms_migration`): the default re-derives whenever `studies` changes identity, but
 * an analyst's manual pick is preserved across unrelated re-renders.
 *
 * `studies.length < 2` renders the degraded "nothing to compare" state (design.md TC4) — never a
 * table with fabricated cells.
 */
import { Component, computed, input, linkedSignal } from '@angular/core';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { formatEsNumber } from '../nullable-value/es-number-format';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { DEFAULT_VERDICT_LABELS } from '../verdict-scale/verdict-scale.component';
import {
  deriveStudyComparison,
  twoMostRecentStudies,
  type ComparisonRangeValue,
  type ComparisonRow,
  type ComparisonRowKind,
} from './study-comparator.derive';

export const DEFAULT_COMPARISON_ROW_LABELS: Record<ComparisonRowKind, string> = {
  verdict: 'Veredicto',
  fairValueBase: 'Valor base',
  fairValueRange: 'Rango bear–bull',
  price: 'Precio en la fecha',
  sentiment: 'Sentimiento',
};

function isRangeValue(value: ComparisonRow['valueA']): value is ComparisonRangeValue {
  return value !== null && typeof value === 'object';
}

@Component({
  selector: 'au-study-comparator',
  imports: [HlmSelectImports, NullableValue],
  host: { class: 'block' },
  template: `
    @if (studies().length < 2) {
      <p
        data-testid="comparator-degraded"
        class="text-muted-foreground text-sm"
      >
        {{ degradedMessage() }}
      </p>
    } @else {
      <div class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label class="text-muted-foreground mb-1 block text-xs">{{ studyALabel() }}</label>
          <hlm-select
            data-testid="comparator-select-a"
            [value]="selectedAId()"
            (valueChange)="onSelectA($event)"
          >
            <hlm-select-trigger class="w-full">
              <hlm-select-placeholder>{{ studyALabel() }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ studyOptionLabel(value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (study of studies(); track study.id) {
                <hlm-select-item [value]="study.id">
                  {{ studyOptionLabel(study.id) }}
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
        </div>
        <div>
          <label class="text-muted-foreground mb-1 block text-xs">{{ studyBLabel() }}</label>
          <hlm-select
            data-testid="comparator-select-b"
            [value]="selectedBId()"
            (valueChange)="onSelectB($event)"
          >
            <hlm-select-trigger class="w-full">
              <hlm-select-placeholder>{{ studyBLabel() }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ studyOptionLabel(value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (study of studies(); track study.id) {
                <hlm-select-item [value]="study.id">
                  {{ studyOptionLabel(study.id) }}
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
        </div>
      </div>

      <table
        data-testid="comparator-table"
        class="w-full text-sm"
      >
        <thead>
          <tr class="text-muted-foreground text-left text-xs">
            <th class="py-1 font-normal"></th>
            <th class="py-1 font-normal">{{ studyALabel() }}</th>
            <th class="py-1 font-normal">{{ studyBLabel() }}</th>
            <th class="py-1 text-right font-normal">Δ</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.kind) {
            <tr class="border-border/50 border-t">
              <td class="text-muted-foreground py-1.5 text-xs">{{ rowLabels()[row.kind] }}</td>
              <td class="py-1.5">
                @switch (row.kind) {
                  @case ('verdict') {
                    {{ verdictLabels()[toVerdict(row.valueA)] }}
                  }
                  @case ('fairValueRange') {
                    @if (toRange(row.valueA); as range) {
                      <au-nullable-value
                        [value]="range.low"
                        [noDataLabel]="noDataLabel()"
                      />
                      –
                      <au-nullable-value
                        [value]="range.high"
                        [noDataLabel]="noDataLabel()"
                      />
                    }
                  }
                  @case ('sentiment') {
                    <span class="text-muted-foreground">{{ noDataLabel() }}</span>
                  }
                  @default {
                    <au-nullable-value
                      [value]="toNumber(row.valueA)"
                      [noDataLabel]="noDataLabel()"
                    />
                  }
                }
              </td>
              <td class="py-1.5">
                @switch (row.kind) {
                  @case ('verdict') {
                    {{ verdictLabels()[toVerdict(row.valueB)] }}
                  }
                  @case ('fairValueRange') {
                    @if (toRange(row.valueB); as range) {
                      <au-nullable-value
                        [value]="range.low"
                        [noDataLabel]="noDataLabel()"
                      />
                      –
                      <au-nullable-value
                        [value]="range.high"
                        [noDataLabel]="noDataLabel()"
                      />
                    }
                  }
                  @case ('sentiment') {
                    <span class="text-muted-foreground">{{ noDataLabel() }}</span>
                  }
                  @default {
                    <au-nullable-value
                      [value]="toNumber(row.valueB)"
                      [noDataLabel]="noDataLabel()"
                    />
                  }
                }
              </td>
              <td
                class="py-1.5 text-right font-mono"
                [class]="deltaClass(row)"
              >
                {{ deltaLabel(row) }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class StudyComparator {
  /** `studyDate` ASCENDING (design.md Decision 2) — the two most recent are the LAST two entries. */
  /** No ordering contract is assumed here — `twoMostRecentStudies` re-sorts by `studyDate` itself. */
  readonly studies = input.required<GapFinderStudy[]>();

  readonly verdictLabels = input<Record<GapFinderStudyVerdictEnum, string>>(DEFAULT_VERDICT_LABELS);
  readonly rowLabels = input<Record<ComparisonRowKind, string>>(DEFAULT_COMPARISON_ROW_LABELS);
  readonly noDataLabel = input('— sin dato');
  readonly studyALabel = input('Estudio A');
  readonly studyBLabel = input('Estudio B');
  readonly degradedMessage = input(
    'Esta empresa no tiene suficientes estudios para comparar todavía.',
  );

  protected readonly selectedAId = linkedSignal<string | null>(
    () => twoMostRecentStudies(this.studies())?.[0].id ?? null,
  );

  protected readonly selectedBId = linkedSignal<string | null>(
    () => twoMostRecentStudies(this.studies())?.[1].id ?? null,
  );

  private readonly studyA = computed(
    () => this.studies().find((study) => study.id === this.selectedAId()) ?? null,
  );
  private readonly studyB = computed(
    () => this.studies().find((study) => study.id === this.selectedBId()) ?? null,
  );

  protected readonly rows = computed<ComparisonRow[]>(() => {
    const a = this.studyA();
    const b = this.studyB();
    return a && b ? deriveStudyComparison(a, b) : [];
  });

  protected onSelectA(id: string | null | undefined): void {
    if (id) this.selectedAId.set(id);
  }

  protected onSelectB(id: string | null | undefined): void {
    if (id) this.selectedBId.set(id);
  }

  protected studyOptionLabel(id: string | null | undefined): string {
    const study = this.studies().find((s) => s.id === id);
    if (!study) return '';
    const date = new Date(study.studyDate).toLocaleDateString('es-ES');
    return `${date} · ${this.verdictLabels()[study.verdict]}`;
  }

  protected toVerdict(value: ComparisonRow['valueA']): GapFinderStudyVerdictEnum {
    return value as GapFinderStudyVerdictEnum;
  }

  protected toNumber(value: ComparisonRow['valueA']): number | null {
    return typeof value === 'number' ? value : null;
  }

  protected toRange(value: ComparisonRow['valueA']): ComparisonRangeValue | null {
    return isRangeValue(value) ? value : null;
  }

  protected deltaLabel(row: ComparisonRow): string {
    if (row.delta === null) return this.noDataLabel();
    const sign = row.delta > 0 ? '+' : '';
    return `${sign}${formatEsNumber(row.delta, 1)}`;
  }

  protected deltaClass(row: ComparisonRow): string {
    switch (row.deltaSign) {
      case 'positive':
        return 'text-success';
      case 'negative':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  }
}
