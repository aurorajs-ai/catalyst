/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  itemLabelOf,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-purchase-invoice-header-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSelectImports,
    DatePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="purchase-invoice-header-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.InvoiceNumber') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierInvoiceNumber') }}
          </label>
          <input
            id="supplierInvoiceNumber"
            [formField]="signalForm.supplierInvoiceNumber"
            hlmInput
          />
          @for (error of signalForm.supplierInvoiceNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.ExternalId') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.LegalEntityId') }}
          </label>
          <hlm-select
            [formField]="signalForm.legalEntityId"
            [itemToString]="legalEntityItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="legalEntityId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of legalEntityOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.legalEntityId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.FiscalPositionId') }}
          </label>
          <au-search-select
            [inputId]="'fiscalPositionId'"
            [formField]="signalForm.fiscalPositionId"
            [options]="fiscalPositionOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.fiscalPositionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierLegalName') }}
          </label>
          <input
            id="supplierLegalName"
            [formField]="signalForm.supplierLegalName"
            hlmInput
          />
          @for (error of signalForm.supplierLegalName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierTin') }}
          </label>
          <input
            id="supplierTin"
            [formField]="signalForm.supplierTin"
            hlmInput
          />
          @for (error of signalForm.supplierTin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierAddressLine1') }}
          </label>
          <input
            id="supplierAddressLine1"
            [formField]="signalForm.supplierAddressLine1"
            hlmInput
          />
          @for (error of signalForm.supplierAddressLine1().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierAddressLine2') }}
          </label>
          <input
            id="supplierAddressLine2"
            [formField]="signalForm.supplierAddressLine2"
            hlmInput
          />
          @for (error of signalForm.supplierAddressLine2().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierCity') }}
          </label>
          <input
            id="supplierCity"
            [formField]="signalForm.supplierCity"
            hlmInput
          />
          @for (error of signalForm.supplierCity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierPostalCode') }}
          </label>
          <input
            id="supplierPostalCode"
            [formField]="signalForm.supplierPostalCode"
            hlmInput
          />
          @for (error of signalForm.supplierPostalCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierProvince') }}
          </label>
          <input
            id="supplierProvince"
            [formField]="signalForm.supplierProvince"
            hlmInput
          />
          @for (error of signalForm.supplierProvince().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.SupplierCountryCode') }}
          </label>
          <input
            id="supplierCountryCode"
            [formField]="signalForm.supplierCountryCode"
            hlmInput
          />
          @for (error of signalForm.supplierCountryCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.LegalEntityLegalName') }}
          </label>
          <input
            id="legalEntityLegalName"
            [formField]="signalForm.legalEntityLegalName"
            hlmInput
          />
          @for (error of signalForm.legalEntityLegalName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.LegalEntityTin') }}
          </label>
          <input
            id="legalEntityTin"
            [formField]="signalForm.legalEntityTin"
            hlmInput
          />
          @for (error of signalForm.legalEntityTin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.InvoiceDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.RegistrationDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.registrationDate"
            inputId="registrationDate"
          />
          @for (error of signalForm.registrationDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.ReceivedDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.receivedDate"
            inputId="receivedDate"
          />
          @for (error of signalForm.receivedDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.DueDate') }}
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.Status') }}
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
                {{ t('business-partner-portal.purchase-invoice-header.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DRAFT">
                {{ t('business-partner-portal.purchase-invoice-header.Status.DRAFT') }}
              </hlm-select-item>
              <hlm-select-item value="RECEIVED">
                {{ t('business-partner-portal.purchase-invoice-header.Status.RECEIVED') }}
              </hlm-select-item>
              <hlm-select-item value="APPROVED">
                {{ t('business-partner-portal.purchase-invoice-header.Status.APPROVED') }}
              </hlm-select-item>
              <hlm-select-item value="PAID">
                {{ t('business-partner-portal.purchase-invoice-header.Status.PAID') }}
              </hlm-select-item>
              <hlm-select-item value="PARTIALLY_PAID">
                {{ t('business-partner-portal.purchase-invoice-header.Status.PARTIALLY_PAID') }}
              </hlm-select-item>
              <hlm-select-item value="OVERDUE">
                {{ t('business-partner-portal.purchase-invoice-header.Status.OVERDUE') }}
              </hlm-select-item>
              <hlm-select-item value="CANCELLED">
                {{ t('business-partner-portal.purchase-invoice-header.Status.CANCELLED') }}
              </hlm-select-item>
              <hlm-select-item value="REFUNDED">
                {{ t('business-partner-portal.purchase-invoice-header.Status.REFUNDED') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.Subtotal') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.TaxAmount') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.DiscountAmount') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.TotalAmount') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.PaidAmount') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.CurrencyCode') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.PaymentMethodLabel') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="paymentMethodLabel"
            aria-required="true"
            [formField]="signalForm.paymentMethodLabel"
            hlmInput
          />
          @for (error of signalForm.paymentMethodLabel().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.PaymentMethodId') }}
          </label>
          <hlm-select
            [formField]="signalForm.paymentMethodId"
            [itemToString]="paymentMethodItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="paymentMethodId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of paymentMethodOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.paymentMethodId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.PaymentTermDays') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.Notes') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-header.ApprovalNotes') }}
          </label>
          <textarea
            id="approvalNotes"
            [formField]="signalForm.approvalNotes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.approvalNotes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PurchaseInvoiceHeaderFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPurchaseInvoiceHeader>();
  readonly cancel = output<void>();
  readonly legalEntityOptions = input<BusinessPartnerPortalLegalEntity[]>([]);
  readonly fiscalPositionOptions = input<FiscalPosition[]>([]);
  readonly paymentMethodOptions = input<BusinessPartnerPortalPaymentMethod[]>([]);

  protected readonly legalEntityItemToString = itemLabelOf(this.legalEntityOptions);
  protected readonly paymentMethodItemToString = itemLabelOf(this.paymentMethodOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    invoiceNumber: string;
    supplierInvoiceNumber: string;
    externalId: string;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    fiscalPositionId: string | null;
    supplierLegalName: string;
    supplierTin: string;
    supplierAddressLine1: string;
    supplierAddressLine2: string;
    supplierCity: string;
    supplierPostalCode: string;
    supplierProvince: string;
    supplierCountryCode: string;
    legalEntityLegalName: string;
    legalEntityTin: string;
    invoiceDate: string | null;
    registrationDate: string | null;
    receivedDate: string | null;
    dueDate: string | null;
    status: string | null;
    subtotal: number | null;
    taxAmount: number | null;
    discountAmount: number | null;
    totalAmount: number | null;
    paidAmount: number | null;
    currencyCode: string;
    paymentMethodLabel: string;
    paymentMethodId: string | null;
    paymentTermDays: number | null;
    notes: string;
    approvalNotes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      invoiceNumber: init?.invoiceNumber ?? '',
      supplierInvoiceNumber: init?.supplierInvoiceNumber ?? '',
      externalId: init?.externalId ?? '',
      businessPartnerId: init?.businessPartnerId ?? null,
      legalEntityId: init?.legalEntityId ?? null,
      fiscalPositionId: init?.fiscalPositionId ?? null,
      supplierLegalName: init?.supplierLegalName ?? '',
      supplierTin: init?.supplierTin ?? '',
      supplierAddressLine1: init?.supplierAddressLine1 ?? '',
      supplierAddressLine2: init?.supplierAddressLine2 ?? '',
      supplierCity: init?.supplierCity ?? '',
      supplierPostalCode: init?.supplierPostalCode ?? '',
      supplierProvince: init?.supplierProvince ?? '',
      supplierCountryCode: init?.supplierCountryCode ?? '',
      legalEntityLegalName: init?.legalEntityLegalName ?? '',
      legalEntityTin: init?.legalEntityTin ?? '',
      invoiceDate: init?.invoiceDate ?? null,
      registrationDate: init?.registrationDate ?? null,
      receivedDate: init?.receivedDate ?? null,
      dueDate: init?.dueDate ?? null,
      status: init?.status ?? null,
      subtotal: init?.subtotal ?? 0,
      taxAmount: init?.taxAmount ?? 0,
      discountAmount: init?.discountAmount ?? 0,
      totalAmount: init?.totalAmount ?? 0,
      paidAmount: init?.paidAmount ?? 0,
      currencyCode: init?.currencyCode ?? '',
      paymentMethodLabel: init?.paymentMethodLabel ?? '',
      paymentMethodId: init?.paymentMethodId ?? null,
      paymentTermDays: init?.paymentTermDays ?? null,
      notes: init?.notes ?? '',
      approvalNotes: init?.approvalNotes ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.invoiceNumber);
    maxLength(path.invoiceNumber, 64);
    maxLength(path.supplierInvoiceNumber, 64);
    maxLength(path.externalId, 64);
    maxLength(path.supplierLegalName, 255);
    maxLength(path.supplierTin, 64);
    maxLength(path.supplierAddressLine1, 255);
    maxLength(path.supplierAddressLine2, 255);
    maxLength(path.supplierCity, 128);
    maxLength(path.supplierPostalCode, 64);
    maxLength(path.supplierProvince, 128);
    minLength(path.supplierCountryCode, 2);
    maxLength(path.supplierCountryCode, 2);
    maxLength(path.legalEntityLegalName, 255);
    maxLength(path.legalEntityTin, 64);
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
    required(path.paymentMethodLabel);
    maxLength(path.paymentMethodLabel, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPurchaseInvoiceHeader);
    });
  }
}
