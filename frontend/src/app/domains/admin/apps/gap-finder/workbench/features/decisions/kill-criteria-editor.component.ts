/**
 * Kill-criteria editor for the Esperar and Entrar branches (design D7): add/remove rows of
 * `{criterion, auto, metric?, threshold?, direction?}`. Only when `auto` is on are
 * metric/threshold/direction asked for (design D3 — `auto: false` rows are manual follow-up,
 * never evaluated). Dumb and fully controlled: the OWNER (DecisionFlow) holds the rows and
 * receives the whole new array on every edit.
 */
import { Component, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import type { GapFinderKillCriterionInput } from '@src/src/app/aurora.types';

export type KillCriterionRow = GapFinderKillCriterionInput;

const DIRECTION_OPTIONS = ['above', 'below'] as const;

@Component({
  selector: 'au-kill-criteria-editor',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmInputImports,
    HlmSelectImports,
    NgIcon,
  ],
  providers: [provideIcons({ lucidePlus, lucideTrash2 }), provideTranslocoScope('gap-finder')],
  template: `
    <div *transloco="let t; scope: 'gap-finder'">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium">{{ t('gap-finder.decisions.KillCriteriaTitle') }}</span>
        <button
          type="button"
          hlmBtn
          variant="ghost"
          size="sm"
          (click)="addRow()"
        >
          <ng-icon
            name="lucidePlus"
            aria-hidden="true"
            size="16"
          />
          {{ t('gap-finder.decisions.KillCriteriaAdd') }}
        </button>
      </div>
      <p class="text-muted-foreground mb-2 text-xs">
        {{ t('gap-finder.decisions.KillCriteriaHint') }}
      </p>

      @for (row of rows(); track $index; let i = $index) {
        <div
          data-testid="kill-criterion-row"
          class="border-border mb-2 rounded-md border p-3"
        >
          <div class="flex items-start gap-2">
            <input
              type="text"
              class="flex-1"
              [attr.aria-label]="t('gap-finder.decisions.KillCriterionLabel')"
              [placeholder]="t('gap-finder.decisions.KillCriterionPlaceholder')"
              [value]="row.criterion"
              hlmInput
              (input)="updateRow(i, { criterion: inputValueOf($event) })"
            />
            <button
              type="button"
              [attr.aria-label]="t('gap-finder.decisions.KillCriteriaRemove')"
              hlmBtn
              variant="ghost"
              size="icon-sm"
              (click)="removeRow(i)"
            >
              <ng-icon
                name="lucideTrash2"
                aria-hidden="true"
                size="16"
              />
            </button>
          </div>

          <label class="mt-2 flex items-center gap-2 text-sm">
            <hlm-checkbox
              [checked]="row.auto"
              (checkedChange)="updateRow(i, { auto: $event === true })"
            />
            {{ t('gap-finder.decisions.KillCriterionAuto') }}
          </label>

          @if (row.auto) {
            <div class="mt-2 grid grid-cols-3 gap-2">
              <input
                type="text"
                class="font-mono"
                [attr.aria-label]="t('gap-finder.decisions.KillCriterionMetric')"
                [placeholder]="t('gap-finder.decisions.KillCriterionMetricPlaceholder')"
                [value]="row.metric ?? ''"
                hlmInput
                (input)="updateRow(i, { metric: inputValueOf($event) || null })"
              />
              <input
                type="number"
                class="font-mono"
                [attr.aria-label]="t('gap-finder.decisions.KillCriterionThreshold')"
                [value]="row.threshold ?? ''"
                hlmInput
                inputmode="decimal"
                step="0.01"
                (input)="updateRow(i, { threshold: numberValueOf($event) })"
              />
              <hlm-select
                [value]="row.direction ?? null"
                (valueChange)="updateRow(i, { direction: $event ?? null })"
              >
                <hlm-select-trigger
                  class="w-full"
                  [attr.aria-label]="t('gap-finder.decisions.KillCriterionDirection')"
                >
                  <hlm-select-placeholder>
                    {{ t('gap-finder.decisions.KillCriterionDirection') }}
                  </hlm-select-placeholder>
                  <ng-template
                    hlmSelectValueTemplate
                    let-value
                  >
                    {{ t('gap-finder.decisions.KillCriterionDirectionOptions.' + value) }}
                  </ng-template>
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  @for (option of directionOptions; track option) {
                    <hlm-select-item [value]="option">
                      {{ t('gap-finder.decisions.KillCriterionDirectionOptions.' + option) }}
                    </hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class KillCriteriaEditor {
  readonly rows = input<readonly KillCriterionRow[]>([]);

  readonly rowsChange = output<KillCriterionRow[]>();

  protected readonly directionOptions = DIRECTION_OPTIONS;

  protected addRow(): void {
    this.rowsChange.emit([...this.rows(), { criterion: '', auto: false }]);
  }

  protected removeRow(index: number): void {
    this.rowsChange.emit(this.rows().filter((_, i) => i !== index));
  }

  protected updateRow(index: number, patch: Partial<KillCriterionRow>): void {
    this.rowsChange.emit(this.rows().map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  protected inputValueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected numberValueOf(event: Event): number | null {
    const raw = (event.target as HTMLInputElement).value;
    if (raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }
}
