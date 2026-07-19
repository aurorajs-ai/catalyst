/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderBacktestRun } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-backtest-run-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="backtest-run-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="engineVersion"
          >
            {{ t('gap-finder.backtest-run.EngineVersion') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="engineVersion"
            aria-required="true"
            [formField]="signalForm.engineVersion"
            hlmInput
          />
          @for (error of signalForm.engineVersion().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="universe"
          >
            {{ t('gap-finder.backtest-run.Universe') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="universe"
            aria-required="true"
            [formField]="signalForm.universe"
            hlmInput
          />
          @for (error of signalForm.universe().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="periodStart"
          >
            {{ t('gap-finder.backtest-run.PeriodStart') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.periodStart"
            inputId="periodStart"
          />
          @for (error of signalForm.periodStart().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="periodEnd"
          >
            {{ t('gap-finder.backtest-run.PeriodEnd') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.periodEnd"
            inputId="periodEnd"
          />
          @for (error of signalForm.periodEnd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="rebalance"
          >
            {{ t('gap-finder.backtest-run.Rebalance') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="rebalance"
            aria-required="true"
            [formField]="signalForm.rebalance"
            hlmInput
          />
          @for (error of signalForm.rebalance().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BacktestRunFormComponent {
  // inputs
  readonly initial = input<GapFinderBacktestRun | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderBacktestRun>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    engineVersion: string;
    universe: string;
    periodStart: string | null;
    periodEnd: string | null;
    rebalance: string;
    params: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      engineVersion: init?.engineVersion ?? '',
      universe: init?.universe ?? '',
      periodStart: init?.periodStart ?? null,
      periodEnd: init?.periodEnd ?? null,
      rebalance: init?.rebalance ?? '',
      params: init?.params ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.engineVersion);
    maxLength(path.engineVersion, 16);
    required(path.universe);
    maxLength(path.universe, 255);
    required(path.periodStart);
    required(path.periodEnd);
    required(path.rebalance);
    maxLength(path.rebalance, 16);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderBacktestRun);
    });
  }
}
