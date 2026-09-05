/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  SearchSelect,
  ToOptionsPipe,
  toWireDate,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type BillerCustomer, type BillerInvoice } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-invoice-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    DatePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="invoice-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice.CustomerId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'customerId'"
            [formField]="signalForm.customerId"
            [options]="customerOptions() | toOptions: '{code} - {name} {surname}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.customerId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice.Period') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="period"
            aria-required="true"
            [formField]="signalForm.period"
            hlmInput
          />
          @for (error of signalForm.period().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.invoice.PeriodStart') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.periodStart"
            inputId="periodStart"
          />
          @for (error of signalForm.periodStart().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.invoice.PeriodEnd') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.periodEnd"
            inputId="periodEnd"
          />
          @for (error of signalForm.periodEnd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.invoice.IssuedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.issuedAt"
            inputId="issuedAt"
          />
          @for (error of signalForm.issuedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.invoice.DueDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.dueDate"
            inputId="dueDate"
          />
          @for (error of signalForm.dueDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class InvoiceFormComponent {
  // inputs
  readonly initial = input<BillerInvoice | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerInvoice>();
  readonly cancel = output<void>();
  readonly customerOptions = input<BillerCustomer[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    billingRunId: string | null;
    customerId: string | null;
    period: string;
    periodStart: string | null;
    periodEnd: string | null;
    issuedAt: string | null;
    dueDate: string | null;
    remittanceId: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      billingRunId: init?.billingRunId ?? null,
      customerId: init?.customerId ?? null,
      period: init?.period ?? '',
      periodStart: toWireDate(init?.periodStart),
      periodEnd: toWireDate(init?.periodEnd),
      issuedAt: toWireDate(init?.issuedAt),
      dueDate: toWireDate(init?.dueDate),
      remittanceId: init?.remittanceId ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.customerId);
    required(path.period);
    minLength(path.period, 6);
    maxLength(path.period, 6);
    required(path.periodStart);
    required(path.periodEnd);
    required(path.issuedAt);
    required(path.dueDate);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerInvoice);
    });
  }
}
