/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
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
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type BillerCustomer, type BillerService } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-service-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    DateTimePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="service-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.service.RequestId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="requestId"
            aria-required="true"
            [formField]="signalForm.requestId"
            hlmInput
          />
          @for (error of signalForm.requestId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.service.CustomerId') }}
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
            {{ t('biller.service.DeviceCode') }}
          </label>
          <input
            id="deviceCode"
            [formField]="signalForm.deviceCode"
            hlmInput
          />
          @for (error of signalForm.deviceCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.service.ServiceType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.serviceType">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="serviceType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.service.ServiceType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ORA">
                {{ t('biller.service.ServiceType.ORA') }}
              </hlm-select-item>
              <hlm-select-item value="EESS">
                {{ t('biller.service.ServiceType.EESS') }}
              </hlm-select-item>
              <hlm-select-item value="REST">
                {{ t('biller.service.ServiceType.REST') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.serviceType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.service.OccurredAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [formField]="signalForm.occurredAt"
            inputId="occurredAt"
          />
          @for (error of signalForm.occurredAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.service.Amount') }}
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
            {{ t('biller.service.DiscountAmount') }}
          </label>
          <input
            id="discountAmount"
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
      </form>
    </ng-container>
  `,
})
export class ServiceFormComponent {
  // inputs
  readonly initial = input<BillerService | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerService>();
  readonly cancel = output<void>();
  readonly customerOptions = input<BillerCustomer[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    requestId: string;
    customerId: string | null;
    deviceCode: string;
    serviceType: string | null;
    occurredAt: string | null;
    amount: number | null;
    discountAmount: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      requestId: init?.requestId ?? '',
      customerId: init?.customerId ?? null,
      deviceCode: init?.deviceCode ?? '',
      serviceType: init?.serviceType ?? null,
      occurredAt: toWireDateTime(init?.occurredAt),
      amount: init?.amount ?? null,
      discountAmount: init?.discountAmount ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.requestId);
    maxLength(path.requestId, 64);
    required(path.customerId);
    maxLength(path.deviceCode, 64);
    required(path.serviceType);
    required(path.occurredAt);
    required(path.amount);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerService);
    });
  }
}
