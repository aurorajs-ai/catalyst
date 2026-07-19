/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderCompany } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-company-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="company-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ticker"
          >
            {{ t('gap-finder.company.Ticker') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="ticker"
            aria-required="true"
            [formField]="signalForm.ticker"
            hlmInput
          />
          @for (error of signalForm.ticker().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('gap-finder.company.Name') }}
          </label>
          <input
            id="name"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="sector"
          >
            {{ t('gap-finder.company.Sector') }}
          </label>
          <input
            id="sector"
            [formField]="signalForm.sector"
            hlmInput
          />
          @for (error of signalForm.sector().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="industry"
          >
            {{ t('gap-finder.company.Industry') }}
          </label>
          <input
            id="industry"
            [formField]="signalForm.industry"
            hlmInput
          />
          @for (error of signalForm.industry().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="country"
          >
            {{ t('gap-finder.company.Country') }}
          </label>
          <input
            id="country"
            [formField]="signalForm.country"
            hlmInput
          />
          @for (error of signalForm.country().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="cik"
          >
            {{ t('gap-finder.company.Cik') }}
          </label>
          <input
            id="cik"
            [formField]="signalForm.cik"
            hlmInput
          />
          @for (error of signalForm.cik().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="isin"
          >
            {{ t('gap-finder.company.Isin') }}
          </label>
          <input
            id="isin"
            [formField]="signalForm.isin"
            hlmInput
          />
          @for (error of signalForm.isin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="fiscalYearEnd"
          >
            {{ t('gap-finder.company.FiscalYearEnd') }}
          </label>
          <input
            id="fiscalYearEnd"
            [formField]="signalForm.fiscalYearEnd"
            hlmInput
          />
          @for (error of signalForm.fiscalYearEnd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="reportingCurrency"
          >
            {{ t('gap-finder.company.ReportingCurrency') }}
          </label>
          <input
            id="reportingCurrency"
            [formField]="signalForm.reportingCurrency"
            hlmInput
          />
          @for (error of signalForm.reportingCurrency().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CompanyFormComponent {
  // inputs
  readonly initial = input<GapFinderCompany | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderCompany>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ticker: string;
    name: string;
    sector: string;
    industry: string;
    country: string;
    cik: string;
    isin: string;
    fiscalYearEnd: string;
    reportingCurrency: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ticker: init?.ticker ?? '',
      name: init?.name ?? '',
      sector: init?.sector ?? '',
      industry: init?.industry ?? '',
      country: init?.country ?? '',
      cik: init?.cik ?? '',
      isin: init?.isin ?? '',
      fiscalYearEnd: init?.fiscalYearEnd ?? '',
      reportingCurrency: init?.reportingCurrency ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.ticker);
    maxLength(path.ticker, 16);
    maxLength(path.name, 255);
    maxLength(path.sector, 128);
    maxLength(path.industry, 128);
    maxLength(path.country, 64);
    maxLength(path.cik, 16);
    maxLength(path.isin, 16);
    maxLength(path.fiscalYearEnd, 8);
    maxLength(path.reportingCurrency, 8);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderCompany);
    });
  }
}
