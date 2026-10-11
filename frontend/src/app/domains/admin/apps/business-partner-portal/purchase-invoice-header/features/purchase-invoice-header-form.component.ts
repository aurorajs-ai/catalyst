/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  applyEach,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import {
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  customFieldGroupHasErrors,
  DatePicker,
  itemLabelOf,
  mergeCustomFieldCaptureModel,
  orderCustomFieldGroups,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
  type CustomFieldCaptureValue,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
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
    HlmSwitchImports,
    HlmSelectImports,
    DatePicker,
    SearchSelect,
    ToOptionsPipe,
    HlmTabsImports,
    HlmCardImports,
    NgTemplateOutlet,
    CustomFieldCaptureForm,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <ng-template #staticFields>
        <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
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
          <hlm-field class="col-span-12 pt-9 md:col-span-3">
            <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
                 reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
                 it via closest(label). A static 'for' would WIN over that binding and could
                 then disagree with the id the switch really renders. -->
            <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
                 when a checkable control inside it is on. Spartan means that as a card
                 affordance; a switch row does not want it. Neutralized here instead of in
                 the vendored directive, so a Spartan update cannot silently bring it back. -->
            <label
              class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
              hlmFieldLabel
            >
              <hlm-switch
                class="mr-2"
                [formField]="signalForm.hasManualTaxAmounts"
                inputId="hasManualTaxAmounts"
              />
              {{ t('business-partner-portal.purchase-invoice-header.HasManualTaxAmounts') }}
            </label>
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
            </label>
            <input
              id="currencyCode"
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
            </label>
            <input
              id="paymentMethodLabel"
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
        </div>
      </ng-template>
      <form
        id="purchase-invoice-header-form"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        @if (customFieldTabGroups().length > 0) {
          <div
            [tab]="activeTab()"
            hlmTabs
            (tabActivated)="activeTab.set($event)"
          >
            <hlm-tabs-list class="w-full">
              <button
                type="button"
                hlmTabsTrigger="main"
              >
                {{ t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeader') }}
                @if (mainHasErrors()) {
                  <span class="text-destructive ml-1">!</span>
                }
              </button>
              @for (group of customFieldTabGroups(); track group.groupId) {
                <button
                  type="button"
                  [hlmTabsTrigger]="group.groupId"
                >
                  @if (group.icon) {
                    <img
                      alt=""
                      class="mr-1 inline-block size-4 align-text-bottom"
                      [src]="group.icon"
                    />
                  }
                  {{ group.label }}
                  @if (customFieldGroupTabIdsWithErrors().has(group.groupId)) {
                    <span class="text-destructive ml-1">!</span>
                  }
                </button>
              }
            </hlm-tabs-list>
            <div hlmTabsContent="main">
              <section hlmCard>
                <div hlmCardHeader>
                  <h3 hlmCardTitle>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetails'
                      )
                    }}
                  </h3>
                  <p hlmCardDescription>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetailsDescription'
                      )
                    }}
                  </p>
                </div>
                <div hlmCardContent>
                  <ng-container *ngTemplateOutlet="staticFields" />
                  <au-custom-field-capture-form
                    [fields]="signalForm.customFieldValues"
                    [groups]="customFieldSectionGroups()"
                  />
                </div>
              </section>
            </div>
            @for (group of customFieldTabGroups(); track group.groupId) {
              <div [hlmTabsContent]="group.groupId">
                <section hlmCard>
                  <div hlmCardHeader>
                    <h3
                      class="flex items-center gap-2"
                      hlmCardTitle
                    >
                      @if (group.icon) {
                        <img
                          alt=""
                          class="size-4"
                          [src]="group.icon"
                        />
                      }
                      {{ group.label }}
                    </h3>
                  </div>
                  <div hlmCardContent>
                    <au-custom-field-capture-form
                      [fields]="signalForm.customFieldValues"
                      [groups]="[group]"
                      [showGroupHeader]="false"
                    />
                  </div>
                </section>
              </div>
            }
          </div>
        } @else {
          <section hlmCard>
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{
                  t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetails')
                }}
              </h3>
              <p hlmCardDescription>
                {{
                  t(
                    'business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetailsDescription'
                  )
                }}
              </p>
            </div>
            <div hlmCardContent>
              <ng-container *ngTemplateOutlet="staticFields" />
              <au-custom-field-capture-form
                [fields]="signalForm.customFieldValues"
                [groups]="customFieldSectionGroups()"
              />
            </div>
          </section>
        }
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

  // custom fields (migrate-custom-field-capture-to-signal-forms, D1-D4)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoiceHeader'),
    {
      initialValue: { groups: [] },
    },
  );
  protected readonly customFieldGroups = computed(() =>
    orderCustomFieldGroups(this.customFieldCatalog().groups),
  );
  // The GraphQL-codegen'd read type for the nullable-list relation
  // (`[<Aggregate>CustomFieldValue]`) is `Maybe<T>[]` — individual elements
  // may be null, not only the list itself — the value must be filtered
  // before it feeds `buildCustomFieldCaptureModel`.
  protected readonly customFieldValuesInitial = computed(() =>
    (this.initial()?.customFieldValues ?? []).filter(
      (value): value is NonNullable<typeof value> => value != null,
    ),
  );
  /* add-encrypted-custom-field-type, design.md D6: the persisted rows still arrive for an
     ENCRYPTED definition (only the value column is masked) — a required ENCRYPTED with an
     already-persisted row counts as answered without re-typing it. */
  protected readonly customFieldPersistedDefinitionIds = computed(
    () => new Set(this.customFieldValuesInitial().map((value) => value.definitionId)),
  );
  /* D1: the entry schema (applyEach, below) and D3's buildCustomFieldSubmission
     both read the current catalog off signals — a late-arriving or changed
     catalog re-evaluates without rebuilding the form (AC#2). */
  private readonly customFieldDefinitions = computed(() =>
    this.customFieldGroups().flatMap((group) => group.definitions),
  );
  private readonly customFieldDefinitionsById = computed(
    () =>
      new Map(
        this.customFieldDefinitions().map((definition) => [definition.definitionId, definition]),
      ),
  );
  /* D4: the value every `customFieldValues` field is seeded FROM for the
     current catalog. Feeds both the model seed (below) and D3's
     "differs from seed" comparison in buildCustomFieldSubmission. */
  private readonly customFieldSeed = computed(() =>
    buildCustomFieldCaptureModel(this.customFieldDefinitions(), this.customFieldValuesInitial()),
  );

  // form
  protected readonly model = linkedSignal<
    {
      initial: BusinessPartnerPortalPurchaseInvoiceHeader | null;
      customFieldSeed: Record<string, CustomFieldCaptureValue>;
    },
    {
      id: string | null;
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
      subtotal: number | null;
      taxAmount: number | null;
      hasManualTaxAmounts: boolean;
      discountAmount: number | null;
      totalAmount: number | null;
      paidAmount: number | null;
      currencyCode: string;
      paymentMethodLabel: string;
      paymentMethodId: string | null;
      paymentTermDays: number | null;
      notes: string;
      approvalNotes: string;
      customFieldValues: Record<string, CustomFieldCaptureValue>;
    }
  >({
    source: () => ({
      initial: this.initial(),
      customFieldSeed: this.customFieldSeed(),
    }),
    computation: (source, previous) => {
      if (previous && previous.source.initial === source.initial) {
        return {
          ...previous.value,
          customFieldValues: mergeCustomFieldCaptureModel(
            previous.value.customFieldValues,
            source.customFieldSeed,
          ),
        };
      }
      const init = source.initial;
      return {
        id: init?.id ?? null,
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
        subtotal: init?.subtotal ?? 0,
        taxAmount: init?.taxAmount ?? 0,
        hasManualTaxAmounts: init?.hasManualTaxAmounts ?? false,
        discountAmount: init?.discountAmount ?? 0,
        totalAmount: init?.totalAmount ?? 0,
        paidAmount: init?.paidAmount ?? 0,
        currencyCode: init?.currencyCode ?? '',
        paymentMethodLabel: init?.paymentMethodLabel ?? '',
        paymentMethodId: init?.paymentMethodId ?? null,
        paymentTermDays: init?.paymentTermDays ?? null,
        notes: init?.notes ?? '',
        approvalNotes: init?.approvalNotes ?? '',
        customFieldValues: source.customFieldSeed,
      };
    },
  });

  readonly signalForm = form(this.model, (path) => {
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
    required(path.subtotal);
    required(path.taxAmount);
    required(path.discountAmount);
    required(path.totalAmount);
    required(path.paidAmount);
    minLength(path.currencyCode, 3);
    maxLength(path.currencyCode, 3);
    maxLength(path.paymentMethodLabel, 128);
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(
        this.customFieldDefinitionsById,
        this.customFieldPersistedDefinitionIds,
      ),
    );
  });

  readonly activeTab = signal<string>('main');

  /* Custom-field groups split into "section" groups (rendered under the
     static fields — inside this form's first tab panel when it declares its
     own tabs, or the "main" panel otherwise) and "tab" groups (each rendered
     in its own panel). */
  protected readonly customFieldSectionGroups = computed(() =>
    this.customFieldGroups().filter((group) => !group.isTab),
  );
  protected readonly customFieldTabGroups = computed(() =>
    this.customFieldGroups().filter((group) => group.isTab === true),
  );
  protected readonly customFieldGroupTabIdsWithErrors = computed(() => {
    const withErrors = this.customFieldTabGroups().filter((group) =>
      customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
    );
    return new Set(withErrors.map((group) => group.groupId));
  });
  /* design D3: with no YAML tabs, every emitted field belongs to the
     synthetic "main" tab. */
  protected readonly mainHasErrors = computed<boolean>(() => {
    const states = [
      this.signalForm.supplierInvoiceNumber(),
      this.signalForm.externalId(),
      this.signalForm.legalEntityId(),
      this.signalForm.fiscalPositionId(),
      this.signalForm.supplierLegalName(),
      this.signalForm.supplierTin(),
      this.signalForm.supplierAddressLine1(),
      this.signalForm.supplierAddressLine2(),
      this.signalForm.supplierCity(),
      this.signalForm.supplierPostalCode(),
      this.signalForm.supplierProvince(),
      this.signalForm.supplierCountryCode(),
      this.signalForm.legalEntityLegalName(),
      this.signalForm.legalEntityTin(),
      this.signalForm.invoiceDate(),
      this.signalForm.registrationDate(),
      this.signalForm.receivedDate(),
      this.signalForm.dueDate(),
      this.signalForm.subtotal(),
      this.signalForm.taxAmount(),
      this.signalForm.hasManualTaxAmounts(),
      this.signalForm.discountAmount(),
      this.signalForm.totalAmount(),
      this.signalForm.paidAmount(),
      this.signalForm.currencyCode(),
      this.signalForm.paymentMethodLabel(),
      this.signalForm.paymentMethodId(),
      this.signalForm.paymentTermDays(),
      this.signalForm.notes(),
      this.signalForm.approvalNotes(),
    ];
    return (
      states.some((s) => s.invalid() && s.touched()) ||
      this.customFieldSectionGroups().some((group) =>
        customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
      )
    );
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { customFieldValues, ...modelRest } = this.model();
      this.save.emit({
        ...modelRest,
        customFieldValues: buildCustomFieldSubmission(
          this.customFieldDefinitions(),
          customFieldValues,
          this.customFieldSeed(),
        ),
      } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader);
    });
    const firstErroredTab = this.findFirstTabWithErrors();
    if (firstErroredTab !== null) this.activeTab.set(firstErroredTab);
  }

  private findFirstTabWithErrors(): string | null {
    const tabs: Array<[string, () => boolean]> = [['main', () => this.mainHasErrors()]];
    for (const group of this.customFieldTabGroups()) {
      tabs.push([group.groupId, () => this.customFieldGroupTabIdsWithErrors().has(group.groupId)]);
    }
    return tabs.find(([, has]) => has())?.[0] ?? null;
  }
}
