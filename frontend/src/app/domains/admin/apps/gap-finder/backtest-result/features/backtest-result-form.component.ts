/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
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
import {
  type GapFinderBacktestResult,
  type GapFinderBacktestRun,
  type GapFinderCompany,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-backtest-result-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    DatePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="backtest-result-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="backtestRunId"
          >
            {{ t('gap-finder.backtest-result.BacktestRunId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'backtestRunId'"
            [formField]="signalForm.backtestRunId"
            [options]="backtestRunOptions()"
            [columns]="backtestRunColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.backtest-result.BacktestRunId')"
          />
          @for (error of signalForm.backtestRunId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="asOf"
          >
            {{ t('gap-finder.backtest-result.AsOf') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.asOf"
            inputId="asOf"
          />
          @for (error of signalForm.asOf().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.backtest-result.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.backtest-result.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="verdict"
          >
            {{ t('gap-finder.backtest-result.Verdict') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.verdict">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="verdict"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.backtest-result.Verdict.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="HIGHLY_OVERVALUED">
                {{ t('gap-finder.backtest-result.Verdict.HIGHLY_OVERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="OVERVALUED">
                {{ t('gap-finder.backtest-result.Verdict.OVERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="FAIRLY_VALUED">
                {{ t('gap-finder.backtest-result.Verdict.FAIRLY_VALUED') }}
              </hlm-select-item>
              <hlm-select-item value="UNDERVALUED">
                {{ t('gap-finder.backtest-result.Verdict.UNDERVALUED') }}
              </hlm-select-item>
              <hlm-select-item value="HIGHLY_UNDERVALUED">
                {{ t('gap-finder.backtest-result.Verdict.HIGHLY_UNDERVALUED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.verdict().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="compositeScore"
          >
            {{ t('gap-finder.backtest-result.CompositeScore') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="compositeScore"
            aria-required="true"
            type="number"
            [formField]="signalForm.compositeScore"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.compositeScore().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fwdReturn6M"
          >
            {{ t('gap-finder.backtest-result.FwdReturn6M') }}
          </label>
          <input
            id="fwdReturn6M"
            type="number"
            [formField]="signalForm.fwdReturn6M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fwdReturn6M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fwdReturn12M"
          >
            {{ t('gap-finder.backtest-result.FwdReturn12M') }}
          </label>
          <input
            id="fwdReturn12M"
            type="number"
            [formField]="signalForm.fwdReturn12M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fwdReturn12M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fwdReturn24M"
          >
            {{ t('gap-finder.backtest-result.FwdReturn24M') }}
          </label>
          <input
            id="fwdReturn24M"
            type="number"
            [formField]="signalForm.fwdReturn24M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fwdReturn24M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sectorReturn12M"
          >
            {{ t('gap-finder.backtest-result.SectorReturn12M') }}
          </label>
          <input
            id="sectorReturn12M"
            type="number"
            [formField]="signalForm.sectorReturn12M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.sectorReturn12M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="marketReturn12M"
          >
            {{ t('gap-finder.backtest-result.MarketReturn12M') }}
          </label>
          <input
            id="marketReturn12M"
            type="number"
            [formField]="signalForm.marketReturn12M"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.marketReturn12M().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BacktestResultFormComponent {
  // inputs
  readonly initial = input<GapFinderBacktestResult | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderBacktestResult>();
  readonly cancel = output<void>();
  readonly backtestRunOptions = input<GapFinderBacktestRun[]>([]);
  readonly backtestRunColumns = input<DataTableColumnDef<GapFinderBacktestRun>[]>([]);
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    backtestRunId: string | null;
    asOf: string | null;
    companyId: string | null;
    verdict: string | null;
    compositeScore: number | null;
    fwdReturn6M: number | null;
    fwdReturn12M: number | null;
    fwdReturn24M: number | null;
    sectorReturn12M: number | null;
    marketReturn12M: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      backtestRunId: init?.backtestRunId ?? null,
      asOf: init?.asOf ?? null,
      companyId: init?.companyId ?? null,
      verdict: init?.verdict ?? null,
      compositeScore: init?.compositeScore ?? null,
      fwdReturn6M: init?.fwdReturn6M ?? null,
      fwdReturn12M: init?.fwdReturn12M ?? null,
      fwdReturn24M: init?.fwdReturn24M ?? null,
      sectorReturn12M: init?.sectorReturn12M ?? null,
      marketReturn12M: init?.marketReturn12M ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.backtestRunId);
    required(path.asOf);
    required(path.companyId);
    required(path.verdict);
    required(path.compositeScore);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderBacktestResult);
    });
  }
}
