/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, toWireDateTime, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BillerBillingRun } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-billing-run-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="billing-run-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.Period') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.Cycle') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="cycle"
            aria-required="true"
            [formField]="signalForm.cycle"
            hlmInput
          />
          @for (error of signalForm.cycle().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.State') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.state">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="state"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('biller.billing-run.State.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="CREATED">
                {{ t('biller.billing-run.State.CREATED') }}
              </hlm-select-item>
              <hlm-select-item value="VALIDATING">
                {{ t('biller.billing-run.State.VALIDATING') }}
              </hlm-select-item>
              <hlm-select-item value="IN_PROGRESS">
                {{ t('biller.billing-run.State.IN_PROGRESS') }}
              </hlm-select-item>
              <hlm-select-item value="COMPLETED">
                {{ t('biller.billing-run.State.COMPLETED') }}
              </hlm-select-item>
              <hlm-select-item value="COMPLETED_WITH_ERRORS">
                {{ t('biller.billing-run.State.COMPLETED_WITH_ERRORS') }}
              </hlm-select-item>
              <hlm-select-item value="FAILED">
                {{ t('biller.billing-run.State.FAILED') }}
              </hlm-select-item>
              <hlm-select-item value="CANCELLED">
                {{ t('biller.billing-run.State.CANCELLED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.state().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.FailureReason') }}
          </label>
          <textarea
            id="failureReason"
            [formField]="signalForm.failureReason"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.failureReason().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.StartedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.startedAt"
            inputId="startedAt"
          />
          @for (error of signalForm.startedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.FinishedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.finishedAt"
            inputId="finishedAt"
          />
          @for (error of signalForm.finishedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('biller.billing-run.CancelledAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.cancelledAt"
            inputId="cancelledAt"
          />
          @for (error of signalForm.cancelledAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BillingRunFormComponent {
  // inputs
  readonly initial = input<BillerBillingRun | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerBillingRun>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    period: string;
    cycle: string;
    state: string | null;
    launchedByAccountId: string | null;
    failureReason: string;
    startedAt: string | null;
    finishedAt: string | null;
    cancelledAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      period: init?.period ?? '',
      cycle: init?.cycle ?? '',
      state: init?.state ?? null,
      launchedByAccountId: init?.launchedByAccountId ?? null,
      failureReason: init?.failureReason ?? '',
      startedAt: toWireDateTime(init?.startedAt),
      finishedAt: toWireDateTime(init?.finishedAt),
      cancelledAt: toWireDateTime(init?.cancelledAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.period);
    minLength(path.period, 6);
    maxLength(path.period, 6);
    required(path.cycle);
    maxLength(path.cycle, 8);
    required(path.state);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerBillingRun);
    });
  }
}
