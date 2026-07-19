/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  DateTimePicker,
  itemLabelOf,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPaymentCollectionMode,
  type BusinessPartnerPortalPaymentMode,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-payment-collection-mode-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    DatePicker,
    DateTimePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="payment-collection-mode-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="businessPartnerId"
          >
            {{ t('business-partner-portal.payment-collection-mode.BusinessPartnerId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'businessPartnerId'"
            [formField]="signalForm.businessPartnerId"
            [options]="businessPartnerOptions() | toOptions: '{tin}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.businessPartnerId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="paymentModeId"
          >
            {{ t('business-partner-portal.payment-collection-mode.PaymentModeId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.paymentModeId"
            [itemToString]="paymentModeItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="paymentModeId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of paymentModeOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.paymentModeId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="label"
          >
            {{ t('business-partner-portal.payment-collection-mode.Label') }}
          </label>
          <input
            id="label"
            [formField]="signalForm.label"
            hlmInput
          />
          @for (error of signalForm.label().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="accountNumber"
          >
            {{ t('business-partner-portal.payment-collection-mode.AccountNumber') }}
          </label>
          <input
            id="accountNumber"
            [formField]="signalForm.accountNumber"
            hlmInput
          />
          @for (error of signalForm.accountNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="accountHolderName"
          >
            {{ t('business-partner-portal.payment-collection-mode.AccountHolderName') }}
          </label>
          <input
            id="accountHolderName"
            [formField]="signalForm.accountHolderName"
            hlmInput
          />
          @for (error of signalForm.accountHolderName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="bankName"
          >
            {{ t('business-partner-portal.payment-collection-mode.BankName') }}
          </label>
          <input
            id="bankName"
            [formField]="signalForm.bankName"
            hlmInput
          />
          @for (error of signalForm.bankName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="routingNumber"
          >
            {{ t('business-partner-portal.payment-collection-mode.RoutingNumber') }}
          </label>
          <input
            id="routingNumber"
            [formField]="signalForm.routingNumber"
            hlmInput
          />
          @for (error of signalForm.routingNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="iban"
          >
            {{ t('business-partner-portal.payment-collection-mode.Iban') }}
          </label>
          <input
            id="iban"
            [formField]="signalForm.iban"
            hlmInput
          />
          @for (error of signalForm.iban().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="swiftCode"
          >
            {{ t('business-partner-portal.payment-collection-mode.SwiftCode') }}
          </label>
          <input
            id="swiftCode"
            [formField]="signalForm.swiftCode"
            hlmInput
          />
          @for (error of signalForm.swiftCode().errors(); track error.kind) {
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
            {{ t('business-partner-portal.payment-collection-mode.CurrencyCode') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="expirationDate"
          >
            {{ t('business-partner-portal.payment-collection-mode.ExpirationDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.expirationDate"
            inputId="expirationDate"
          />
          @for (error of signalForm.expirationDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isPrimary"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isPrimary"
              inputId="isPrimary"
            />
            {{ t('business-partner-portal.payment-collection-mode.IsPrimary') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('business-partner-portal.payment-collection-mode.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="notes"
          >
            {{ t('business-partner-portal.payment-collection-mode.Notes') }}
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
            for="lastUsedAt"
          >
            {{ t('business-partner-portal.payment-collection-mode.LastUsedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.lastUsedAt"
            inputId="lastUsedAt"
          />
          @for (error of signalForm.lastUsedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PaymentCollectionModeFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPaymentCollectionMode | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPaymentCollectionMode>();
  readonly cancel = output<void>();
  readonly businessPartnerOptions = input<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly paymentModeOptions = input<BusinessPartnerPortalPaymentMode[]>([]);

  protected readonly paymentModeItemToString = itemLabelOf(this.paymentModeOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    businessPartnerId: string | null;
    paymentModeId: string | null;
    label: string;
    accountNumber: string;
    accountHolderName: string;
    bankName: string;
    routingNumber: string;
    iban: string;
    swiftCode: string;
    currencyCode: string;
    expirationDate: string | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string;
    lastUsedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      businessPartnerId: init?.businessPartnerId ?? null,
      paymentModeId: init?.paymentModeId ?? null,
      label: init?.label ?? '',
      accountNumber: init?.accountNumber ?? '',
      accountHolderName: init?.accountHolderName ?? '',
      bankName: init?.bankName ?? '',
      routingNumber: init?.routingNumber ?? '',
      iban: init?.iban ?? '',
      swiftCode: init?.swiftCode ?? '',
      currencyCode: init?.currencyCode ?? '',
      expirationDate: init?.expirationDate ?? null,
      isPrimary: init?.isPrimary ?? false,
      isActive: init?.isActive ?? false,
      notes: init?.notes ?? '',
      lastUsedAt: init?.lastUsedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.businessPartnerId);
    required(path.paymentModeId);
    maxLength(path.label, 128);
    maxLength(path.accountNumber, 128);
    maxLength(path.accountHolderName, 128);
    maxLength(path.bankName, 128);
    maxLength(path.routingNumber, 64);
    maxLength(path.iban, 34);
    maxLength(path.swiftCode, 11);
    minLength(path.currencyCode, 3);
    maxLength(path.currencyCode, 3);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPaymentCollectionMode);
    });
  }
}
