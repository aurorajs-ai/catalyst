/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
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
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BillerBillingRunError, type BillerCustomer } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-billing-run-error-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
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
        id="billing-run-error-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.Stage') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.stage">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="stage"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.billing-run-error.Stage.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="SYNC">
                {{ t('biller.billing-run-error.Stage.SYNC') }}
              </hlm-select-item>
              <hlm-select-item value="CYCLE">
                {{ t('biller.billing-run-error.Stage.CYCLE') }}
              </hlm-select-item>
              <hlm-select-item value="CUSTOMER">
                {{ t('biller.billing-run-error.Stage.CUSTOMER') }}
              </hlm-select-item>
              <hlm-select-item value="INVOICE">
                {{ t('biller.billing-run-error.Stage.INVOICE') }}
              </hlm-select-item>
              <hlm-select-item value="PDF">
                {{ t('biller.billing-run-error.Stage.PDF') }}
              </hlm-select-item>
              <hlm-select-item value="REMITTANCE">
                {{ t('biller.billing-run-error.Stage.REMITTANCE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.stage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.CustomerId') }}
          </label>
          <au-search-select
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
            {{ t('biller.billing-run-error.JobId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="jobId"
            aria-required="true"
            [formField]="signalForm.jobId"
            hlmInput
          />
          @for (error of signalForm.jobId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.Attempts') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="attempts"
            aria-required="true"
            type="number"
            [formField]="signalForm.attempts"
            step="1"
            hlmInput
          />
          @for (error of signalForm.attempts().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.Error') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="error"
            aria-required="true"
            [formField]="signalForm.error"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.error().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.RecordedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [formField]="signalForm.recordedAt"
            inputId="recordedAt"
          />
          @for (error of signalForm.recordedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-error.RetriedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.retriedAt"
            inputId="retriedAt"
          />
          @for (error of signalForm.retriedAt().errors(); track error.kind) {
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
              [formField]="signalForm.isResolved"
              inputId="isResolved"
            />
            {{ t('biller.billing-run-error.IsResolved') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BillingRunErrorFormComponent {
  // inputs
  readonly initial = input<BillerBillingRunError | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerBillingRunError>();
  readonly cancel = output<void>();
  readonly customerOptions = input<BillerCustomer[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    billingRunId: string | null;
    stage: string | null;
    customerId: string | null;
    jobId: string;
    attempts: number | null;
    error: string;
    recordedAt: string | null;
    retriedAt: string | null;
    isResolved: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      billingRunId: init?.billingRunId ?? null,
      stage: init?.stage ?? null,
      customerId: init?.customerId ?? null,
      jobId: init?.jobId ?? '',
      attempts: init?.attempts ?? null,
      error: init?.error ?? '',
      recordedAt: toWireDateTime(init?.recordedAt),
      retriedAt: toWireDateTime(init?.retriedAt),
      isResolved: init?.isResolved ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.stage);
    required(path.jobId);
    maxLength(path.jobId, 64);
    required(path.attempts);
    required(path.error);
    required(path.recordedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerBillingRunError);
    });
  }
}
