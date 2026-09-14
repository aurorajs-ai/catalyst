/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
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
import {
  type BillerCustomer,
  type BillerDevice,
  type BillerTransit,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-transit-form',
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
        id="transit-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <h4 class="col-span-full text-sm font-semibold">
          {{ t('biller.transit.Identification') }}
        </h4>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.transit.ExternalId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="externalId"
            aria-required="true"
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
            {{ t('biller.transit.DeviceId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.transit.CustomerId') }}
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

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">
          {{ t('biller.transit.Classification') }}
        </h4>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.transit.EventType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.eventType">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="eventType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.transit.EventType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="CHARGE">
                {{ t('biller.transit.EventType.CHARGE') }}
              </hlm-select-item>
              <hlm-select-item value="CREDIT">
                {{ t('biller.transit.EventType.CREDIT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.eventType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.transit.BusinessLine') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.businessLine">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="businessLine"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.transit.BusinessLine.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="HIGHWAY">
                {{ t('biller.transit.BusinessLine.HIGHWAY') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('biller.transit.BusinessLine.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.businessLine().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.transit.OccurredAt') }}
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

        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.transit.Details') }}</h4>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.transit.Description') }}
          </label>
          <input
            id="description"
            [formField]="signalForm.description"
            hlmInput
          />
          @for (error of signalForm.description().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.transit.Entry') }}
          </label>
          <input
            id="entry"
            [formField]="signalForm.entry"
            hlmInput
          />
          @for (error of signalForm.entry().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.transit.Route') }}
          </label>
          <input
            id="route"
            [formField]="signalForm.route"
            hlmInput
          />
          @for (error of signalForm.route().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field-separator class="col-span-full" />
        <h4 class="col-span-full text-sm font-semibold">{{ t('biller.transit.Amounts') }}</h4>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.transit.BaseAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="baseAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.baseAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.baseAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.transit.DiscountAmount') }}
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
            {{ t('biller.transit.TaxRate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="taxRate"
            aria-required="true"
            type="number"
            [formField]="signalForm.taxRate"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.taxRate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.transit.NetAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="netAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.netAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.netAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.transit.GrossAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="grossAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.grossAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.grossAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TransitFormComponent {
  // inputs
  readonly initial = input<BillerTransit | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerTransit>();
  readonly cancel = output<void>();
  readonly deviceOptions = input<BillerDevice[]>([]);
  readonly customerOptions = input<BillerCustomer[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    externalId: string;
    deviceId: string | null;
    customerId: string | null;
    eventType: string | null;
    businessLine: string | null;
    occurredAt: string | null;
    description: string;
    baseAmount: number | null;
    discountAmount: number | null;
    taxRate: number | null;
    netAmount: number | null;
    grossAmount: number | null;
    entry: string;
    route: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      externalId: init?.externalId ?? '',
      deviceId: init?.deviceId ?? null,
      customerId: init?.customerId ?? null,
      eventType: init?.eventType ?? null,
      businessLine: init?.businessLine ?? null,
      occurredAt: toWireDateTime(init?.occurredAt),
      description: init?.description ?? '',
      baseAmount: init?.baseAmount ?? null,
      discountAmount: init?.discountAmount ?? null,
      taxRate: init?.taxRate ?? null,
      netAmount: init?.netAmount ?? null,
      grossAmount: init?.grossAmount ?? null,
      entry: init?.entry ?? '',
      route: init?.route ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.externalId);
    maxLength(path.externalId, 64);
    required(path.deviceId);
    required(path.customerId);
    required(path.eventType);
    required(path.businessLine);
    required(path.occurredAt);
    maxLength(path.description, 255);
    required(path.baseAmount);
    required(path.discountAmount);
    required(path.taxRate);
    required(path.netAmount);
    required(path.grossAmount);
    maxLength(path.entry, 255);
    maxLength(path.route, 255);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerTransit);
    });
  }
}
