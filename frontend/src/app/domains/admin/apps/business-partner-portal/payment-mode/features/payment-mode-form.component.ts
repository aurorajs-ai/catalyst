/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BusinessPartnerPortalPaymentMode } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-payment-mode-form',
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
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="payment-mode-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="externalId"
          >
            {{ t('business-partner-portal.payment-mode.ExternalId') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('business-partner-portal.payment-mode.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('business-partner-portal.payment-mode.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="description"
          >
            {{ t('business-partner-portal.payment-mode.Description') }}
          </label>
          <textarea
            id="description"
            [formField]="signalForm.description"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.description().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="type"
          >
            {{ t('business-partner-portal.payment-mode.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.payment-mode.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ELECTRONIC">
                {{ t('business-partner-portal.payment-mode.Type.ELECTRONIC') }}
              </hlm-select-item>
              <hlm-select-item value="CASH">
                {{ t('business-partner-portal.payment-mode.Type.CASH') }}
              </hlm-select-item>
              <hlm-select-item value="CHECK">
                {{ t('business-partner-portal.payment-mode.Type.CHECK') }}
              </hlm-select-item>
              <hlm-select-item value="CARD">
                {{ t('business-partner-portal.payment-mode.Type.CARD') }}
              </hlm-select-item>
              <hlm-select-item value="WIRE">
                {{ t('business-partner-portal.payment-mode.Type.WIRE') }}
              </hlm-select-item>
              <hlm-select-item value="DIRECT_DEBIT">
                {{ t('business-partner-portal.payment-mode.Type.DIRECT_DEBIT') }}
              </hlm-select-item>
              <hlm-select-item value="DIGITAL_WALLET">
                {{ t('business-partner-portal.payment-mode.Type.DIGITAL_WALLET') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('business-partner-portal.payment-mode.Type.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isAccountNumberRequired"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isAccountNumberRequired"
              inputId="isAccountNumberRequired"
            />
            {{ t('business-partner-portal.payment-mode.IsAccountNumberRequired') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isRoutingInfoRequired"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isRoutingInfoRequired"
              inputId="isRoutingInfoRequired"
            />
            {{ t('business-partner-portal.payment-mode.IsRoutingInfoRequired') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isRecurringSupported"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isRecurringSupported"
              inputId="isRecurringSupported"
            />
            {{ t('business-partner-portal.payment-mode.IsRecurringSupported') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sort"
          >
            {{ t('business-partner-portal.payment-mode.Sort') }}
          </label>
          <input
            id="sort"
            type="number"
            [formField]="signalForm.sort"
            step="1"
            hlmInput
          />
          @for (error of signalForm.sort().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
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
            {{ t('business-partner-portal.payment-mode.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PaymentModeFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPaymentMode | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPaymentMode>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    externalId: string;
    code: string;
    name: string;
    description: string;
    type: string | null;
    isAccountNumberRequired: boolean;
    isRoutingInfoRequired: boolean;
    isRecurringSupported: boolean;
    sort: number | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      externalId: init?.externalId ?? '',
      code: init?.code ?? '',
      name: init?.name ?? '',
      description: init?.description ?? '',
      type: init?.type ?? null,
      isAccountNumberRequired: init?.isAccountNumberRequired ?? false,
      isRoutingInfoRequired: init?.isRoutingInfoRequired ?? false,
      isRecurringSupported: init?.isRecurringSupported ?? false,
      sort: init?.sort ?? null,
      isActive: init?.isActive ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.externalId, 64);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    required(path.type);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPaymentMode);
    });
  }
}
