/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SearchSelect, ToOptionsPipe, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type BillerDevice, type BillerInvoiceLine } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-invoice-line-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="invoice-line-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.Concept') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="concept"
            aria-required="true"
            [formField]="signalForm.concept"
            hlmInput
          />
          @for (error of signalForm.concept().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.DeviceId') }}
          </label>
          <au-search-select
            [inputId]="'deviceId'"
            [formField]="signalForm.deviceId"
            [options]="deviceOptions() | toOptions: '{code} - {serialNumber}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.deviceId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.DeviceCount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="deviceCount"
            aria-required="true"
            type="number"
            [formField]="signalForm.deviceCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.deviceCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.Quantity') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="quantity"
            aria-required="true"
            type="number"
            [formField]="signalForm.quantity"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.quantity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.NetAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="netAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.netAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.TaxRate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="taxRate"
            aria-required="true"
            type="number"
            [formField]="signalForm.taxRate"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.taxRate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.GrossAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="grossAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.grossAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.grossAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.SourceRef') }}
          </label>
          <input
            id="sourceRef"
            [formField]="signalForm.sourceRef"
            hlmInput
          />
          @for (error of signalForm.sourceRef().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.invoice-line.Sort') }}
          </label>
          <input
            id="sort"
            type="number"
            [formField]="signalForm.sort"
            step="1"
            hlmInput
          />
          @for (error of signalForm.sort().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class InvoiceLineFormComponent {
  // inputs
  readonly initial = input<BillerInvoiceLine | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerInvoiceLine>();
  readonly cancel = output<void>();
  readonly deviceOptions = input<BillerDevice[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    invoiceId: string | null;
    concept: string;
    deviceId: string | null;
    deviceCount: number | null;
    quantity: number | null;
    netAmount: number | null;
    taxRate: number | null;
    grossAmount: number | null;
    sourceRef: string;
    sort: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      invoiceId: init?.invoiceId ?? null,
      concept: init?.concept ?? '',
      deviceId: init?.deviceId ?? null,
      deviceCount: init?.deviceCount ?? null,
      quantity: init?.quantity ?? null,
      netAmount: init?.netAmount ?? null,
      taxRate: init?.taxRate ?? null,
      grossAmount: init?.grossAmount ?? null,
      sourceRef: init?.sourceRef ?? '',
      sort: init?.sort ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.concept);
    maxLength(path.concept, 255);
    required(path.deviceCount);
    required(path.quantity);
    required(path.netAmount);
    required(path.taxRate);
    required(path.grossAmount);
    maxLength(path.sourceRef, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerInvoiceLine);
    });
  }
}
