/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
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
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type BillerDevice, type BillerPromotion } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-promotion-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    DateTimePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="promotion-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.promotion.Code') }}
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
            {{ t('biller.promotion.DeviceId') }}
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

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.promotion.Description') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.promotion.Scope') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.scope">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="scope"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.promotion.Scope.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DEVICE">
                {{ t('biller.promotion.Scope.DEVICE') }}
              </hlm-select-item>
              <hlm-select-item value="SERVICE">
                {{ t('biller.promotion.Scope.SERVICE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.scope().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.promotion.RuleType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.ruleType">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="ruleType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.promotion.RuleType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PERCENTAGE">
                {{ t('biller.promotion.RuleType.PERCENTAGE') }}
              </hlm-select-item>
              <hlm-select-item value="FIXED_AMOUNT">
                {{ t('biller.promotion.RuleType.FIXED_AMOUNT') }}
              </hlm-select-item>
              <hlm-select-item value="FREE">
                {{ t('biller.promotion.RuleType.FREE') }}
              </hlm-select-item>
              <hlm-select-item value="FORCE_PAY_PER_USE">
                {{ t('biller.promotion.RuleType.FORCE_PAY_PER_USE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.ruleType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.promotion.RuleValue') }}
          </label>
          <input
            id="ruleValue"
            type="number"
            [formField]="signalForm.ruleValue"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ruleValue().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.promotion.StartsAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [formField]="signalForm.startsAt"
            inputId="startsAt"
          />
          @for (error of signalForm.startsAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.promotion.EndsAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.endsAt"
            inputId="endsAt"
          />
          @for (error of signalForm.endsAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-6">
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
            {{ t('biller.promotion.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PromotionFormComponent {
  // inputs
  readonly initial = input<BillerPromotion | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerPromotion>();
  readonly cancel = output<void>();
  readonly deviceOptions = input<BillerDevice[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    deviceId: string | null;
    description: string;
    scope: string | null;
    ruleType: string | null;
    ruleValue: number | null;
    startsAt: string | null;
    endsAt: string | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      deviceId: init?.deviceId ?? null,
      description: init?.description ?? '',
      scope: init?.scope ?? null,
      ruleType: init?.ruleType ?? null,
      ruleValue: init?.ruleValue ?? null,
      startsAt: toWireDateTime(init?.startsAt),
      endsAt: toWireDateTime(init?.endsAt),
      isActive: init?.isActive ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.deviceId);
    maxLength(path.description, 510);
    required(path.scope);
    required(path.ruleType);
    required(path.startsAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerPromotion);
    });
  }
}
