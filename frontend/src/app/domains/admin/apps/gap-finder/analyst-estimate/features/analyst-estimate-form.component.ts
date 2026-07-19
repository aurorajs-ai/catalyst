/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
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
import { type GapFinderAnalystEstimate, type GapFinderCompany } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-analyst-estimate-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DatePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="analyst-estimate-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.analyst-estimate.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.analyst-estimate.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="targetFiscalYear"
          >
            {{ t('gap-finder.analyst-estimate.TargetFiscalYear') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="targetFiscalYear"
            aria-required="true"
            type="number"
            [formField]="signalForm.targetFiscalYear"
            step="1"
            hlmInput
          />
          @for (error of signalForm.targetFiscalYear().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="estimateDate"
          >
            {{ t('gap-finder.analyst-estimate.EstimateDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.estimateDate"
            inputId="estimateDate"
          />
          @for (error of signalForm.estimateDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="revenueEstimate"
          >
            {{ t('gap-finder.analyst-estimate.RevenueEstimate') }}
          </label>
          <input
            id="revenueEstimate"
            type="number"
            [formField]="signalForm.revenueEstimate"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revenueEstimate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="epsEstimate"
          >
            {{ t('gap-finder.analyst-estimate.EpsEstimate') }}
          </label>
          <input
            id="epsEstimate"
            type="number"
            [formField]="signalForm.epsEstimate"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.epsEstimate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="revenueEstimateHigh"
          >
            {{ t('gap-finder.analyst-estimate.RevenueEstimateHigh') }}
          </label>
          <input
            id="revenueEstimateHigh"
            type="number"
            [formField]="signalForm.revenueEstimateHigh"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revenueEstimateHigh().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="revenueEstimateLow"
          >
            {{ t('gap-finder.analyst-estimate.RevenueEstimateLow') }}
          </label>
          <input
            id="revenueEstimateLow"
            type="number"
            [formField]="signalForm.revenueEstimateLow"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revenueEstimateLow().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="analystCount"
          >
            {{ t('gap-finder.analyst-estimate.AnalystCount') }}
          </label>
          <input
            id="analystCount"
            type="number"
            [formField]="signalForm.analystCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.analystCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-8">
          <label
            hlmLabel
            for="source"
          >
            {{ t('gap-finder.analyst-estimate.Source') }}
          </label>
          <input
            id="source"
            [formField]="signalForm.source"
            hlmInput
          />
          @for (error of signalForm.source().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AnalystEstimateFormComponent {
  // inputs
  readonly initial = input<GapFinderAnalystEstimate | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderAnalystEstimate>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    targetFiscalYear: number | null;
    estimateDate: string | null;
    revenueEstimate: number | null;
    epsEstimate: number | null;
    revenueEstimateHigh: number | null;
    revenueEstimateLow: number | null;
    analystCount: number | null;
    source: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      targetFiscalYear: init?.targetFiscalYear ?? null,
      estimateDate: init?.estimateDate ?? null,
      revenueEstimate: init?.revenueEstimate ?? null,
      epsEstimate: init?.epsEstimate ?? null,
      revenueEstimateHigh: init?.revenueEstimateHigh ?? null,
      revenueEstimateLow: init?.revenueEstimateLow ?? null,
      analystCount: init?.analystCount ?? null,
      source: init?.source ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.targetFiscalYear);
    required(path.estimateDate);
    maxLength(path.source, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderAnalystEstimate);
    });
  }
}
