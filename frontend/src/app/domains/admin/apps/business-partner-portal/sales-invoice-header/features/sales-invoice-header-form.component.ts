/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BusinessPartnerPortalSalesInvoiceHeader } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sales-invoice-header-form',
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
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="sales-invoice-header-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="invoiceNumber"
          >
            {{ t('business-partner-portal.sales-invoice-header.InvoiceNumber') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="invoiceNumber"
            aria-required="true"
            [formField]="signalForm.invoiceNumber"
            hlmInput
          />
          @for (error of signalForm.invoiceNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="externalId"
          >
            {{ t('business-partner-portal.sales-invoice-header.ExternalId') }}
          </label>
          <input
            id="externalId"
            [formField]="signalForm.externalId"
            hlmInput
          />
          @for (error of signalForm.externalId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="externalSystemCode"
          >
            {{ t('business-partner-portal.sales-invoice-header.ExternalSystemCode') }}
          </label>
          <input
            id="externalSystemCode"
            [formField]="signalForm.externalSystemCode"
            hlmInput
          />
          @for (error of signalForm.externalSystemCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="invoiceDate"
          >
            {{ t('business-partner-portal.sales-invoice-header.InvoiceDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.invoiceDate"
            inputId="invoiceDate"
          />
          @for (error of signalForm.invoiceDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="dueDate"
          >
            {{ t('business-partner-portal.sales-invoice-header.DueDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.dueDate"
            inputId="dueDate"
          />
          @for (error of signalForm.dueDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="status"
          >
            {{ t('business-partner-portal.sales-invoice-header.Status') }}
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
                {{ t('business-partner-portal.sales-invoice-header.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DRAFT">
                {{ t('business-partner-portal.sales-invoice-header.Status.DRAFT') }}
              </hlm-select-item>
              <hlm-select-item value="SENT">
                {{ t('business-partner-portal.sales-invoice-header.Status.SENT') }}
              </hlm-select-item>
              <hlm-select-item value="PAID">
                {{ t('business-partner-portal.sales-invoice-header.Status.PAID') }}
              </hlm-select-item>
              <hlm-select-item value="PARTIALLY_PAID">
                {{ t('business-partner-portal.sales-invoice-header.Status.PARTIALLY_PAID') }}
              </hlm-select-item>
              <hlm-select-item value="OVERDUE">
                {{ t('business-partner-portal.sales-invoice-header.Status.OVERDUE') }}
              </hlm-select-item>
              <hlm-select-item value="CANCELLED">
                {{ t('business-partner-portal.sales-invoice-header.Status.CANCELLED') }}
              </hlm-select-item>
              <hlm-select-item value="REFUNDED">
                {{ t('business-partner-portal.sales-invoice-header.Status.REFUNDED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="subtotal"
          >
            {{ t('business-partner-portal.sales-invoice-header.Subtotal') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="subtotal"
            aria-required="true"
            type="number"
            [formField]="signalForm.subtotal"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.subtotal().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="taxAmount"
          >
            {{ t('business-partner-portal.sales-invoice-header.TaxAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="taxAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.taxAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.taxAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="discountAmount"
          >
            {{ t('business-partner-portal.sales-invoice-header.DiscountAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="discountAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.discountAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.discountAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalAmount"
          >
            {{ t('business-partner-portal.sales-invoice-header.TotalAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="totalAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.totalAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.totalAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="paidAmount"
          >
            {{ t('business-partner-portal.sales-invoice-header.PaidAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="paidAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.paidAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.paidAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="currencyCode"
          >
            {{ t('business-partner-portal.sales-invoice-header.CurrencyCode') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="currencyCode"
            aria-required="true"
            [formField]="signalForm.currencyCode"
            hlmInput
          />
          @for (error of signalForm.currencyCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="paymentTermDays"
          >
            {{ t('business-partner-portal.sales-invoice-header.PaymentTermDays') }}
          </label>
          <input
            id="paymentTermDays"
            type="number"
            [formField]="signalForm.paymentTermDays"
            step="1"
            hlmInput
          />
          @for (error of signalForm.paymentTermDays().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="notes"
          >
            {{ t('business-partner-portal.sales-invoice-header.Notes') }}
          </label>
          <textarea
            id="notes"
            [formField]="signalForm.notes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.notes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="customerNotes"
          >
            {{ t('business-partner-portal.sales-invoice-header.CustomerNotes') }}
          </label>
          <textarea
            id="customerNotes"
            [formField]="signalForm.customerNotes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.customerNotes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SalesInvoiceHeaderFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalSalesInvoiceHeader | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalSalesInvoiceHeader>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    invoiceNumber: string;
    externalId: string;
    externalSystemCode: string;
    businessPartnerId: string | null;
    invoiceDate: string | null;
    dueDate: string | null;
    status: string | null;
    subtotal: number | null;
    taxAmount: number | null;
    discountAmount: number | null;
    totalAmount: number | null;
    paidAmount: number | null;
    currencyCode: string;
    paymentTermDays: number | null;
    notes: string;
    customerNotes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      invoiceNumber: init?.invoiceNumber ?? '',
      externalId: init?.externalId ?? '',
      externalSystemCode: init?.externalSystemCode ?? '',
      businessPartnerId: init?.businessPartnerId ?? null,
      invoiceDate: init?.invoiceDate ?? null,
      dueDate: init?.dueDate ?? null,
      status: init?.status ?? null,
      subtotal: init?.subtotal ?? null,
      taxAmount: init?.taxAmount ?? null,
      discountAmount: init?.discountAmount ?? null,
      totalAmount: init?.totalAmount ?? null,
      paidAmount: init?.paidAmount ?? null,
      currencyCode: init?.currencyCode ?? '',
      paymentTermDays: init?.paymentTermDays ?? null,
      notes: init?.notes ?? '',
      customerNotes: init?.customerNotes ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.invoiceNumber);
    maxLength(path.invoiceNumber, 64);
    maxLength(path.externalId, 64);
    maxLength(path.externalSystemCode, 16);
    required(path.invoiceDate);
    required(path.status);
    required(path.subtotal);
    required(path.taxAmount);
    required(path.discountAmount);
    required(path.totalAmount);
    required(path.paidAmount);
    required(path.currencyCode);
    minLength(path.currencyCode, 3);
    maxLength(path.currencyCode, 3);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalSalesInvoiceHeader);
    });
  }
}
