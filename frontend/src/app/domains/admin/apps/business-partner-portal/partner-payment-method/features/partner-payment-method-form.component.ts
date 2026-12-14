/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import {
  AsyncSearchSelect,
  AuroraPasswordInput,
  DatePicker,
  DateTimePicker,
  itemLabelOf,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerPaymentMethod,
  type BusinessPartnerPortalPaymentMethod,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-partner-payment-method-form',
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
    DateTimePicker,
    AsyncSearchSelect,
    AuroraPasswordInput,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="partner-payment-method-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.BusinessPartnerId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-async-search-select
            aria-required="true"
            [inputId]="'businessPartnerId'"
            [formField]="signalForm.businessPartnerId"
            [options]="businessPartnerOptions() | toOptions: '{tenant.name} ({tin})'"
            [loading]="businessPartnerLoading()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
            (searchChange)="businessPartnerSearch.emit($event)"
            (loadMore)="businessPartnerLoadMore.emit()"
          />
          @for (error of signalForm.businessPartnerId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.PaymentMethodId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.paymentMethodId"
            [itemToString]="paymentMethodItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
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

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.Label') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.AccountNumber') }}
          </label>
          <aurora-password-input
            [inputId]="'accountNumber'"
            [formField]="signalForm.accountNumber"
            [showGenerate]="false"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.accountNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.AccountHolderName') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.BankName') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.RoutingNumber') }}
          </label>
          <aurora-password-input
            [inputId]="'routingNumber'"
            [formField]="signalForm.routingNumber"
            [showGenerate]="false"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.routingNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.Iban') }}
          </label>
          <aurora-password-input
            [inputId]="'iban'"
            [formField]="signalForm.iban"
            [showGenerate]="false"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.iban().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.SwiftCode') }}
          </label>
          <aurora-password-input
            [inputId]="'swiftCode'"
            [formField]="signalForm.swiftCode"
            [showGenerate]="false"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.swiftCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.CurrencyCode') }}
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
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.ExpirationDate') }}
          </label>
          <au-date-picker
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
              [formField]="signalForm.isPrimary"
              inputId="isPrimary"
            />
            {{ t('business-partner-portal.partner-payment-method.IsPrimary') }}
          </label>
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
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('business-partner-portal.partner-payment-method.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-payment-method.Notes') }}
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
            {{ t('business-partner-portal.partner-payment-method.LastUsedAt') }}
          </label>
          <au-datetime-picker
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
export class PartnerPaymentMethodFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPartnerPaymentMethod | null>(null);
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
  readonly save = output<BusinessPartnerPortalPartnerPaymentMethod>();
  readonly cancel = output<void>();
  readonly businessPartnerSearch = output<string>();
  readonly businessPartnerLoadMore = output<void>();
  readonly businessPartnerOptions = input<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly businessPartnerLoading = input<boolean>(false);
  readonly paymentMethodOptions = input<BusinessPartnerPortalPaymentMethod[]>([]);

  protected readonly paymentMethodItemToString = itemLabelOf(this.paymentMethodOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    businessPartnerId: string | null;
    paymentMethodId: string | null;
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
      paymentMethodId: init?.paymentMethodId ?? null,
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
      isActive: init?.isActive ?? true,
      notes: init?.notes ?? '',
      lastUsedAt: init?.lastUsedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.businessPartnerId);
    required(path.paymentMethodId);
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
      const payload: Record<string, unknown> = { ...this.model() };
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['accountNumber']) {
        delete payload['accountNumber'];
      }
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['routingNumber']) {
        delete payload['routingNumber'];
      }
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['iban']) {
        delete payload['iban'];
      }
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['swiftCode']) {
        delete payload['swiftCode'];
      }
      this.save.emit(payload as unknown as BusinessPartnerPortalPartnerPaymentMethod);
    });
  }
}
