/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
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
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type BillerBillingCycle, type BillerCustomer } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-customer-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    DatePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="customer-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <h4 class="col-span-full text-sm font-semibold">
          {{ t('biller.customer.Identification') }}
        </h4>
        <hlm-field class="col-span-12 md:col-span-2">
          <label hlmFieldLabel>
            {{ t('biller.customer.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.Surname') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="surname"
            aria-required="true"
            [formField]="signalForm.surname"
            hlmInput
          />
          @for (error of signalForm.surname().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-2">
          <label hlmFieldLabel>
            {{ t('biller.customer.TaxId') }}
          </label>
          <input
            id="taxId"
            [formField]="signalForm.taxId"
            hlmInput
          />
          @for (error of signalForm.taxId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.customer.Contact') }}</h4>
        <hlm-field class="col-span-12 md:col-span-5">
          <label hlmFieldLabel>
            {{ t('biller.customer.Address') }}
          </label>
          <input
            id="address"
            [formField]="signalForm.address"
            hlmInput
          />
          @for (error of signalForm.address().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.customer.PostalCode') }}
          </label>
          <input
            id="postalCode"
            [formField]="signalForm.postalCode"
            hlmInput
          />
          @for (error of signalForm.postalCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.City') }}
          </label>
          <input
            id="city"
            [formField]="signalForm.city"
            hlmInput
          />
          @for (error of signalForm.city().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.Country') }}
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
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('biller.customer.Email') }}
          </label>
          <input
            id="email"
            [formField]="signalForm.email"
            hlmInput
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.customer.Billing') }}</h4>
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('biller.customer.Iban') }}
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
          <label hlmFieldLabel>
            {{ t('biller.customer.BillingCycleId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'billingCycleId'"
            [formField]="signalForm.billingCycleId"
            [options]="billingCycleOptions() | toOptions: '{code} - {name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.billingCycleId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.customer.Registration') }}</h4>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.Status') }}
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
                {{ t('biller.customer.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ACTIVE">
                {{ t('biller.customer.Status.ACTIVE') }}
              </hlm-select-item>
              <hlm-select-item value="INACTIVE">
                {{ t('biller.customer.Status.INACTIVE') }}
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
            {{ t('biller.customer.RegisteredAt') }}
          </label>
          <au-date-picker
            [formField]="signalForm.registeredAt"
            inputId="registeredAt"
          />
          @for (error of signalForm.registeredAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.customer.DeregisteredAt') }}
          </label>
          <au-date-picker
            [formField]="signalForm.deregisteredAt"
            inputId="deregisteredAt"
          />
          @for (error of signalForm.deregisteredAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.customer.Simulation') }}</h4>
        <hlm-field class="col-span-12 pt-9 md:col-span-12">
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
              [formField]="signalForm.isBillingFailureSimulated"
              inputId="isBillingFailureSimulated"
            />
            {{ t('biller.customer.IsBillingFailureSimulated') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomerFormComponent {
  // inputs
  readonly initial = input<BillerCustomer | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerCustomer>();
  readonly cancel = output<void>();
  readonly billingCycleOptions = input<BillerBillingCycle[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    name: string;
    surname: string;
    taxId: string;
    address: string;
    postalCode: string;
    city: string;
    country: string;
    iban: string;
    billingCycleId: string | null;
    status: string | null;
    registeredAt: string | null;
    deregisteredAt: string | null;
    email: string;
    isBillingFailureSimulated: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      name: init?.name ?? '',
      surname: init?.surname ?? '',
      taxId: init?.taxId ?? '',
      address: init?.address ?? '',
      postalCode: init?.postalCode ?? '',
      city: init?.city ?? '',
      country: init?.country ?? '',
      iban: init?.iban ?? '',
      billingCycleId: init?.billingCycleId ?? null,
      status: init?.status ?? null,
      registeredAt: toWireDate(init?.registeredAt),
      deregisteredAt: toWireDate(init?.deregisteredAt),
      email: init?.email ?? '',
      isBillingFailureSimulated: init?.isBillingFailureSimulated ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    required(path.surname);
    maxLength(path.surname, 128);
    maxLength(path.taxId, 64);
    maxLength(path.address, 255);
    maxLength(path.postalCode, 16);
    maxLength(path.city, 128);
    maxLength(path.country, 128);
    maxLength(path.iban, 36);
    required(path.billingCycleId);
    required(path.status);
    maxLength(path.email, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerCustomer);
    });
  }
}
