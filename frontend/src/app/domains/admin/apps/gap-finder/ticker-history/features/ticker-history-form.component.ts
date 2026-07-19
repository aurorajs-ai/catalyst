/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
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
import { type GapFinderCompany, type GapFinderTickerHistory } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ticker-history-form',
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
        id="ticker-history-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.ticker-history.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.ticker-history.CompanyId')"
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
            for="ticker"
          >
            {{ t('gap-finder.ticker-history.Ticker') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="validFrom"
          >
            {{ t('gap-finder.ticker-history.ValidFrom') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.validFrom"
            inputId="validFrom"
          />
          @for (error of signalForm.validFrom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-5">
          <label
            hlmLabel
            for="validTo"
          >
            {{ t('gap-finder.ticker-history.ValidTo') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.validTo"
            inputId="validTo"
          />
          @for (error of signalForm.validTo().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TickerHistoryFormComponent {
  // inputs
  readonly initial = input<GapFinderTickerHistory | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderTickerHistory>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    ticker: string;
    validFrom: string | null;
    validTo: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      ticker: init?.ticker ?? '',
      validFrom: init?.validFrom ?? null,
      validTo: init?.validTo ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.ticker);
    maxLength(path.ticker, 16);
    required(path.validFrom);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderTickerHistory);
    });
  }
}
