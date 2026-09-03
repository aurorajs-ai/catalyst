/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  DateTimePicker,
  SearchSelect,
  ToOptionsPipe,
  toWireDateTime,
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
    DateTimePicker,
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
        <hlm-field class="col-span-12 md:col-span-4">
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.charge.DeviceId') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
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
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('biller.charge.ChargedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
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
      chargedAt: toWireDateTime(init?.chargedAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.customerId);
    required(path.concept);
    maxLength(path.concept, 255);
    required(path.amount);
    required(path.chargedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerCharge);
    });
  }
}
