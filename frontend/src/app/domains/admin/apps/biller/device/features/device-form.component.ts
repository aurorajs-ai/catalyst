/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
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
import {
  type BillerCustomer,
  type BillerDevice,
  type BillerTariff,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-device-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    DatePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="device-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.device.Identification') }}</h4>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.device.CustomerId') }}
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
            {{ t('biller.device.Code') }}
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
            {{ t('biller.device.TariffId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'tariffId'"
            [formField]="signalForm.tariffId"
            [options]="tariffOptions() | toOptions: '{code} - {name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.tariffId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.device.Billing') }}</h4>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.device.FeeMode') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.feeMode">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="feeMode"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.device.FeeMode.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ANNUAL">
                {{ t('biller.device.FeeMode.ANNUAL') }}
              </hlm-select-item>
              <hlm-select-item value="PAY_PER_USE">
                {{ t('biller.device.FeeMode.PAY_PER_USE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.feeMode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.device.PayPerUseFrom') }}
          </label>
          <au-date-picker
            [formField]="signalForm.payPerUseFrom"
            inputId="payPerUseFrom"
          />
          @for (error of signalForm.payPerUseFrom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.device.PayPerUseTo') }}
          </label>
          <au-date-picker
            [formField]="signalForm.payPerUseTo"
            inputId="payPerUseTo"
          />
          @for (error of signalForm.payPerUseTo().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.device.Hardware') }}</h4>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.device.SerialNumber') }}
          </label>
          <input
            id="serialNumber"
            [formField]="signalForm.serialNumber"
            hlmInput
          />
          @for (error of signalForm.serialNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.device.LicensePlate') }}
          </label>
          <input
            id="licensePlate"
            [formField]="signalForm.licensePlate"
            hlmInput
          />
          @for (error of signalForm.licensePlate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.device.Lifecycle') }}</h4>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.device.Status') }}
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
                {{ t('biller.device.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ACTIVE">
                {{ t('biller.device.Status.ACTIVE') }}
              </hlm-select-item>
              <hlm-select-item value="INACTIVE">
                {{ t('biller.device.Status.INACTIVE') }}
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
            {{ t('biller.device.DeliveredAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.deliveredAt"
            inputId="deliveredAt"
          />
          @for (error of signalForm.deliveredAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.device.DeregisteredAt') }}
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
      </form>
    </ng-container>
  `,
})
export class DeviceFormComponent {
  // inputs
  readonly initial = input<BillerDevice | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerDevice>();
  readonly cancel = output<void>();
  readonly customerOptions = input<BillerCustomer[]>([]);
  readonly tariffOptions = input<BillerTariff[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    customerId: string | null;
    code: string;
    tariffId: string | null;
    feeMode: string | null;
    serialNumber: string;
    licensePlate: string;
    status: string | null;
    deliveredAt: string | null;
    deregisteredAt: string | null;
    payPerUseFrom: string | null;
    payPerUseTo: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      customerId: init?.customerId ?? null,
      code: init?.code ?? '',
      tariffId: init?.tariffId ?? null,
      feeMode: init?.feeMode ?? null,
      serialNumber: init?.serialNumber ?? '',
      licensePlate: init?.licensePlate ?? '',
      status: init?.status ?? null,
      deliveredAt: toWireDate(init?.deliveredAt),
      deregisteredAt: toWireDate(init?.deregisteredAt),
      payPerUseFrom: toWireDate(init?.payPerUseFrom),
      payPerUseTo: toWireDate(init?.payPerUseTo),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.customerId);
    required(path.code);
    maxLength(path.code, 64);
    required(path.tariffId);
    required(path.feeMode);
    maxLength(path.serialNumber, 64);
    maxLength(path.licensePlate, 16);
    required(path.status);
    required(path.deliveredAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerDevice);
    });
  }
}
