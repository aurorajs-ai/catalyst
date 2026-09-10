/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, toWireDate, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type BillerTariff } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tariff-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="tariff-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.tariff.Code') }}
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
        <hlm-field class="col-span-12 md:col-span-9">
          <label hlmFieldLabel>
            {{ t('biller.tariff.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.tariff.FeeAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="feeAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.feeAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.feeAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.tariff.FeeMode') }}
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
                {{ t('biller.tariff.FeeMode.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ANNUAL">
                {{ t('biller.tariff.FeeMode.ANNUAL') }}
              </hlm-select-item>
              <hlm-select-item value="PAY_PER_USE">
                {{ t('biller.tariff.FeeMode.PAY_PER_USE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.feeMode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.tariff.ValidFrom') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [formField]="signalForm.validFrom"
            inputId="validFrom"
          />
          @for (error of signalForm.validFrom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.tariff.ValidTo') }}
          </label>
          <au-date-picker
            [formField]="signalForm.validTo"
            inputId="validTo"
          />
          @for (error of signalForm.validTo().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-4">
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
            {{ t('biller.tariff.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TariffFormComponent {
  // inputs
  readonly initial = input<BillerTariff | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerTariff>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    name: string;
    feeAmount: number | null;
    feeMode: string | null;
    validFrom: string | null;
    validTo: string | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      name: init?.name ?? '',
      feeAmount: init?.feeAmount ?? null,
      feeMode: init?.feeMode ?? null,
      validFrom: toWireDate(init?.validFrom),
      validTo: toWireDate(init?.validTo),
      // Manual fix, deliberately divergent from the generator: getPickModelDefault
      // returns a hardcoded 'false' for every boolean and never reads the schema's
      // defaultValue, so a regen proposes `?? false` here and would make every new
      // tariff inactive. The YAML declares defaultValue: true. Reject that hunk when
      // reconciling the .origin until the generator reads defaultValue.
      isActive: init?.isActive ?? true,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 16);
    required(path.name);
    maxLength(path.name, 128);
    required(path.feeAmount);
    required(path.feeMode);
    required(path.validFrom);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerTariff);
    });
  }
}
