/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { Component, computed, effect, input, linkedSignal, output, untracked } from '@angular/core';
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
import {
  type BillerCharge,
  type BillerCustomer,
  type BillerDevice,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-charge-form',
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
        id="charge-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.charge.Identification') }}</h4>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.charge.CustomerId') }}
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

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.charge.DeviceId') }}
          </label>
          <au-search-select
            [inputId]="'deviceId'"
            [formField]="signalForm.deviceId"
            [options]="filteredDeviceOptions() | toOptions: '{code} - {serialNumber}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.deviceId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.charge.Detail') }}</h4>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.charge.Concept') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.charge.Amount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="amount"
            aria-required="true"
            type="number"
            [formField]="signalForm.amount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.amount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.charge.ChargedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.chargedAt"
            inputId="chargedAt"
          />
          @for (error of signalForm.chargedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ChargeFormComponent {
  // inputs
  readonly initial = input<BillerCharge | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerCharge>();
  readonly cancel = output<void>();
  readonly customerOptions = input<BillerCustomer[]>([]);
  readonly deviceOptions = input<BillerDevice[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    customerId: string | null;
    deviceId: string | null;
    concept: string;
    amount: number | null;
    chargedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      customerId: init?.customerId ?? null,
      deviceId: init?.deviceId ?? null,
      concept: init?.concept ?? '',
      amount: init?.amount ?? null,
      chargedAt: toWireDate(init?.chargedAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.customerId);
    required(path.concept);
    maxLength(path.concept, 255);
    required(path.amount);
    required(path.chargedAt);
  });

  // #region AI customizations
  // devices depend on the selected customer: no customer -> no options
  protected readonly filteredDeviceOptions = computed(() => {
    const customerId = this.signalForm.customerId().value();
    if (!customerId) return [];
    return this.deviceOptions().filter((device) => device.customerId === customerId);
  });

  constructor() {
    // changing the customer invalidates a device that belongs to another customer
    effect(() => {
      const customerId = this.signalForm.customerId().value();
      untracked(() => {
        const deviceId = this.model().deviceId;
        if (!deviceId || !this.deviceOptions().length) return;
        const device = this.deviceOptions().find((option) => option.id === deviceId);
        // only rewrite a device we can actually see and verify belongs to another customer —
        // an orphan id absent from the option list is left untouched, not silently cleared
        if (device && device.customerId !== customerId) {
          this.model.update((value) => ({ ...value, deviceId: null }));
        }
      });
    });
  }
  // #endregion

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerCharge);
    });
  }
}
