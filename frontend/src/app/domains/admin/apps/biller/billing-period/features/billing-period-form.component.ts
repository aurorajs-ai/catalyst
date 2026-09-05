/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, toWireDateTime, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type BillerBillingPeriod } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-billing-period-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <form
        id="billing-period-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('biller.billing-period.Period') }}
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
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('biller.billing-period.BilledAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.billedAt"
            inputId="billedAt"
          />
          @for (error of signalForm.billedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BillingPeriodFormComponent {
  // inputs
  readonly initial = input<BillerBillingPeriod | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BillerBillingPeriod>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    period: string;
    currentBillingRunId: string | null;
    billedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      period: init?.period ?? '',
      currentBillingRunId: init?.currentBillingRunId ?? null,
      billedAt: toWireDateTime(init?.billedAt),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.period);
    minLength(path.period, 6);
    maxLength(path.period, 6);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BillerBillingPeriod);
    });
  }
}
