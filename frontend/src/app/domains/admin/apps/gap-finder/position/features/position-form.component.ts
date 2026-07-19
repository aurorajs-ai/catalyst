/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderPosition,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-position-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSelectImports,
    DatePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="position-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.position.CompanyId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'companyId'"
            [formField]="signalForm.companyId"
            [options]="companyOptions()"
            [columns]="companyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.position.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="decisionId"
          >
            {{ t('gap-finder.position.DecisionId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'decisionId'"
            [formField]="signalForm.decisionId"
            [options]="decisionOptions()"
            [columns]="decisionColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.position.DecisionId')"
          />
          @for (error of signalForm.decisionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('gap-finder.position.Status') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.status">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="status"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.position.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="OPEN">
                {{ t('gap-finder.position.Status.OPEN') }}
              </hlm-select-item>
              <hlm-select-item value="CLOSED">
                {{ t('gap-finder.position.Status.CLOSED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="openedAt"
          >
            {{ t('gap-finder.position.OpenedAt') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.openedAt"
            inputId="openedAt"
          />
          @for (error of signalForm.openedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="closedAt"
          >
            {{ t('gap-finder.position.ClosedAt') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.closedAt"
            inputId="closedAt"
          />
          @for (error of signalForm.closedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="exitReason"
          >
            {{ t('gap-finder.position.ExitReason') }}
          </label>
          <hlm-select [formField]="signalForm.exitReason">
            <hlm-select-trigger
              class="w-full"
              buttonId="exitReason"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.position.ExitReason.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="THESIS_FULFILLED">
                {{ t('gap-finder.position.ExitReason.THESIS_FULFILLED') }}
              </hlm-select-item>
              <hlm-select-item value="KILL_CRITERION">
                {{ t('gap-finder.position.ExitReason.KILL_CRITERION') }}
              </hlm-select-item>
              <hlm-select-item value="STOP">
                {{ t('gap-finder.position.ExitReason.STOP') }}
              </hlm-select-item>
              <hlm-select-item value="BETTER_OPPORTUNITY">
                {{ t('gap-finder.position.ExitReason.BETTER_OPPORTUNITY') }}
              </hlm-select-item>
              <hlm-select-item value="MISTAKE_ADMITTED">
                {{ t('gap-finder.position.ExitReason.MISTAKE_ADMITTED') }}
              </hlm-select-item>
              <hlm-select-item value="LIQUIDITY_NEED">
                {{ t('gap-finder.position.ExitReason.LIQUIDITY_NEED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.exitReason().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="exitKillCriterion"
          >
            {{ t('gap-finder.position.ExitKillCriterion') }}
          </label>
          <textarea
            id="exitKillCriterion"
            [formField]="signalForm.exitKillCriterion"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.exitKillCriterion().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="realizedPnl"
          >
            {{ t('gap-finder.position.RealizedPnl') }}
          </label>
          <input
            id="realizedPnl"
            type="number"
            [formField]="signalForm.realizedPnl"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.realizedPnl().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="realizedPnlPct"
          >
            {{ t('gap-finder.position.RealizedPnlPct') }}
          </label>
          <input
            id="realizedPnlPct"
            type="number"
            [formField]="signalForm.realizedPnlPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.realizedPnlPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="benchmarkSectorReturnPct"
          >
            {{ t('gap-finder.position.BenchmarkSectorReturnPct') }}
          </label>
          <input
            id="benchmarkSectorReturnPct"
            type="number"
            [formField]="signalForm.benchmarkSectorReturnPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.benchmarkSectorReturnPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="benchmarkMarketReturnPct"
          >
            {{ t('gap-finder.position.BenchmarkMarketReturnPct') }}
          </label>
          <input
            id="benchmarkMarketReturnPct"
            type="number"
            [formField]="signalForm.benchmarkMarketReturnPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.benchmarkMarketReturnPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="alphaVsSectorPct"
          >
            {{ t('gap-finder.position.AlphaVsSectorPct') }}
          </label>
          <input
            id="alphaVsSectorPct"
            type="number"
            [formField]="signalForm.alphaVsSectorPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.alphaVsSectorPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="alphaVsMarketPct"
          >
            {{ t('gap-finder.position.AlphaVsMarketPct') }}
          </label>
          <input
            id="alphaVsMarketPct"
            type="number"
            [formField]="signalForm.alphaVsMarketPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.alphaVsMarketPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PositionFormComponent {
  // inputs
  readonly initial = input<GapFinderPosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderPosition>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);
  readonly decisionOptions = input<GapFinderDecision[]>([]);
  readonly decisionColumns = input<DataTableColumnDef<GapFinderDecision>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    decisionId: string | null;
    status: string | null;
    openedAt: string | null;
    closedAt: string | null;
    exitReason: string | null;
    exitKillCriterion: string;
    realizedPnl: number | null;
    realizedPnlPct: number | null;
    benchmarkSectorReturnPct: number | null;
    benchmarkMarketReturnPct: number | null;
    alphaVsSectorPct: number | null;
    alphaVsMarketPct: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      decisionId: init?.decisionId ?? null,
      status: init?.status ?? null,
      openedAt: init?.openedAt ?? null,
      closedAt: init?.closedAt ?? null,
      exitReason: init?.exitReason ?? null,
      exitKillCriterion: init?.exitKillCriterion ?? '',
      realizedPnl: init?.realizedPnl ?? null,
      realizedPnlPct: init?.realizedPnlPct ?? null,
      benchmarkSectorReturnPct: init?.benchmarkSectorReturnPct ?? null,
      benchmarkMarketReturnPct: init?.benchmarkMarketReturnPct ?? null,
      alphaVsSectorPct: init?.alphaVsSectorPct ?? null,
      alphaVsMarketPct: init?.alphaVsMarketPct ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.decisionId);
    required(path.status);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderPosition);
    });
  }
}
