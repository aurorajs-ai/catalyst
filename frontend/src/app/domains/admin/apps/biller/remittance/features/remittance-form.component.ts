/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, toWireDateTime, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type BillerRemittance } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-remittance-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="remittance-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.remittance.Period') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="period"
            aria-required="true"
            [formField]="signalForm.period"
            hlmInput
          />
          @for (error of signalForm.period().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.remittance.Status') }}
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
                {{ t('biller.remittance.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="GENERATED">
                {{ t('biller.remittance.Status.GENERATED') }}
              </hlm-select-item>
              <hlm-select-item value="SENT">
                {{ t('biller.remittance.Status.SENT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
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
              [formField]="signalForm.isPartial"
              inputId="isPartial"
            />
            {{ t('biller.remittance.IsPartial') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.remittance.InvoiceCount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="invoiceCount"
            aria-required="true"
            type="number"
            [formField]="signalForm.invoiceCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.invoiceCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.remittance.TotalAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="totalAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.totalAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.totalAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.remittance.GeneratedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [formField]="signalForm.generatedAt"
            inputId="generatedAt"
          />
          @for (error of signalForm.generatedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RemittanceFormComponent {
  // inputs
  readonly initial = input<BillerRemittance | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerRemittance>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    billingRunId: string | null;
    period: string;
    status: string | null;
    isPartial: boolean;
    invoiceCount: number | null;
    totalAmount: number | null;
    generatedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      billingRunId: init?.billingRunId ?? null,
      period: init?.period ?? '',
      status: init?.status ?? null,
      isPartial: init?.isPartial ?? false,
      invoiceCount: init?.invoiceCount ?? null,
      totalAmount: init?.totalAmount ?? null,
      generatedAt: toWireDateTime(init?.generatedAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.period);
    minLength(path.period, 6);
    maxLength(path.period, 6);
    required(path.status);
    required(path.invoiceCount);
    required(path.totalAmount);
    required(path.generatedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerRemittance);
    });
  }
}
