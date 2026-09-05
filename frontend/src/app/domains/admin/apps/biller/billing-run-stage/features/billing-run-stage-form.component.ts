/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DateTimePicker, toWireDateTime, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type BillerBillingRunStage } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-billing-run-stage-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="billing-run-stage-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-stage.Stage') }}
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
                {{ t('biller.billing-run-stage.Stage.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="SYNC">
                {{ t('biller.billing-run-stage.Stage.SYNC') }}
              </hlm-select-item>
              <hlm-select-item value="CYCLE">
                {{ t('biller.billing-run-stage.Stage.CYCLE') }}
              </hlm-select-item>
              <hlm-select-item value="CUSTOMER">
                {{ t('biller.billing-run-stage.Stage.CUSTOMER') }}
              </hlm-select-item>
              <hlm-select-item value="INVOICE">
                {{ t('biller.billing-run-stage.Stage.INVOICE') }}
              </hlm-select-item>
              <hlm-select-item value="PDF">
                {{ t('biller.billing-run-stage.Stage.PDF') }}
              </hlm-select-item>
              <hlm-select-item value="REMITTANCE">
                {{ t('biller.billing-run-stage.Stage.REMITTANCE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.stage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-stage.StartedAt') }}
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

        <hlm-field class="col-span-12 md:col-span-5">
          <label hlmFieldLabel>
            {{ t('biller.billing-run-stage.FinishedAt') }}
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
      </form>
    </ng-container>
  `,
})
export class BillingRunStageFormComponent {
  // inputs
  readonly initial = input<BillerBillingRunStage | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerBillingRunStage>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    billingRunId: string | null;
    stage: string | null;
    startedAt: string | null;
    finishedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      billingRunId: init?.billingRunId ?? null,
      stage: init?.stage ?? null,
      startedAt: toWireDateTime(init?.startedAt),
      finishedAt: toWireDateTime(init?.finishedAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.stage);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerBillingRunStage);
    });
  }
}
