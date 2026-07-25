/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  DateTimePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderAnnualFinancial, type GapFinderCompany } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-annual-financial-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DatePicker,
    DateTimePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="annual-financial-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.annual-financial.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.annual-financial.CompanyId')"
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
            for="fiscalYear"
          >
            {{ t('gap-finder.annual-financial.FiscalYear') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="fiscalYear"
            aria-required="true"
            type="number"
            [formField]="signalForm.fiscalYear"
            step="1"
            hlmInput
          />
          @for (error of signalForm.fiscalYear().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="revenue"
          >
            {{ t('gap-finder.annual-financial.Revenue') }}
          </label>
          <input
            id="revenue"
            type="number"
            [formField]="signalForm.revenue"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.revenue().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ebitda"
          >
            {{ t('gap-finder.annual-financial.Ebitda') }}
          </label>
          <input
            id="ebitda"
            type="number"
            [formField]="signalForm.ebitda"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ebitda().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ebit"
          >
            {{ t('gap-finder.annual-financial.Ebit') }}
          </label>
          <input
            id="ebit"
            type="number"
            [formField]="signalForm.ebit"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ebit().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="netIncome"
          >
            {{ t('gap-finder.annual-financial.NetIncome') }}
          </label>
          <input
            id="netIncome"
            type="number"
            [formField]="signalForm.netIncome"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netIncome().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fcf"
          >
            {{ t('gap-finder.annual-financial.Fcf') }}
          </label>
          <input
            id="fcf"
            type="number"
            [formField]="signalForm.fcf"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.fcf().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalDebt"
          >
            {{ t('gap-finder.annual-financial.TotalDebt') }}
          </label>
          <input
            id="totalDebt"
            type="number"
            [formField]="signalForm.totalDebt"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.totalDebt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="netDebt"
          >
            {{ t('gap-finder.annual-financial.NetDebt') }}
          </label>
          <input
            id="netDebt"
            type="number"
            [formField]="signalForm.netDebt"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netDebt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="cash"
          >
            {{ t('gap-finder.annual-financial.Cash') }}
          </label>
          <input
            id="cash"
            type="number"
            [formField]="signalForm.cash"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.cash().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="equity"
          >
            {{ t('gap-finder.annual-financial.Equity') }}
          </label>
          <input
            id="equity"
            type="number"
            [formField]="signalForm.equity"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.equity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sharesOutstanding"
          >
            {{ t('gap-finder.annual-financial.SharesOutstanding') }}
          </label>
          <input
            id="sharesOutstanding"
            type="number"
            [formField]="signalForm.sharesOutstanding"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.sharesOutstanding().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="grossMargin"
          >
            {{ t('gap-finder.annual-financial.GrossMargin') }}
          </label>
          <input
            id="grossMargin"
            type="number"
            [formField]="signalForm.grossMargin"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.grossMargin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ebitdaMargin"
          >
            {{ t('gap-finder.annual-financial.EbitdaMargin') }}
          </label>
          <input
            id="ebitdaMargin"
            type="number"
            [formField]="signalForm.ebitdaMargin"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ebitdaMargin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="netMargin"
          >
            {{ t('gap-finder.annual-financial.NetMargin') }}
          </label>
          <input
            id="netMargin"
            type="number"
            [formField]="signalForm.netMargin"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netMargin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="roic"
          >
            {{ t('gap-finder.annual-financial.Roic') }}
          </label>
          <input
            id="roic"
            type="number"
            [formField]="signalForm.roic"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.roic().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="roe"
          >
            {{ t('gap-finder.annual-financial.Roe') }}
          </label>
          <input
            id="roe"
            type="number"
            [formField]="signalForm.roe"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.roe().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="filingDate"
          >
            {{ t('gap-finder.annual-financial.FilingDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.filingDate"
            inputId="filingDate"
          />
          @for (error of signalForm.filingDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="fiscalPeriodEnd"
          >
            {{ t('gap-finder.annual-financial.FiscalPeriodEnd') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.fiscalPeriodEnd"
            inputId="fiscalPeriodEnd"
          />
          @for (error of signalForm.fiscalPeriodEnd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="reportedCurrency"
          >
            {{ t('gap-finder.annual-financial.ReportedCurrency') }}
          </label>
          <input
            id="reportedCurrency"
            [formField]="signalForm.reportedCurrency"
            hlmInput
          />
          @for (error of signalForm.reportedCurrency().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="source"
          >
            {{ t('gap-finder.annual-financial.Source') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="ingestedAt"
          >
            {{ t('gap-finder.annual-financial.IngestedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.ingestedAt"
            inputId="ingestedAt"
          />
          @for (error of signalForm.ingestedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AnnualFinancialFormComponent {
  // inputs
  readonly initial = input<GapFinderAnnualFinancial | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderAnnualFinancial>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    fiscalYear: number | null;
    revenue: number | null;
    ebitda: number | null;
    ebit: number | null;
    netIncome: number | null;
    fcf: number | null;
    totalDebt: number | null;
    netDebt: number | null;
    cash: number | null;
    equity: number | null;
    sharesOutstanding: number | null;
    grossMargin: number | null;
    ebitdaMargin: number | null;
    netMargin: number | null;
    roic: number | null;
    roe: number | null;
    filingDate: string | null;
    fiscalPeriodEnd: string | null;
    reportedCurrency: string;
    source: string;
    ingestedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      fiscalYear: init?.fiscalYear ?? null,
      revenue: init?.revenue ?? null,
      ebitda: init?.ebitda ?? null,
      ebit: init?.ebit ?? null,
      netIncome: init?.netIncome ?? null,
      fcf: init?.fcf ?? null,
      totalDebt: init?.totalDebt ?? null,
      netDebt: init?.netDebt ?? null,
      cash: init?.cash ?? null,
      equity: init?.equity ?? null,
      sharesOutstanding: init?.sharesOutstanding ?? null,
      grossMargin: init?.grossMargin ?? null,
      ebitdaMargin: init?.ebitdaMargin ?? null,
      netMargin: init?.netMargin ?? null,
      roic: init?.roic ?? null,
      roe: init?.roe ?? null,
      filingDate: init?.filingDate ?? null,
      fiscalPeriodEnd: init?.fiscalPeriodEnd ?? null,
      reportedCurrency: init?.reportedCurrency ?? '',
      source: init?.source ?? '',
      ingestedAt: init?.ingestedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.fiscalYear);
    maxLength(path.reportedCurrency, 8);
    maxLength(path.source, 64);
    required(path.ingestedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderAnnualFinancial);
    });
  }
}
