/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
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
    HlmTextareaImports,
    HlmSelectImports,
    DatePicker,
    DateTimePicker,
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

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('gap-finder.backtest-run.Status') }}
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
                {{ t('gap-finder.backtest-run.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="QUEUED">
                {{ t('gap-finder.backtest-run.Status.QUEUED') }}
              </hlm-select-item>
              <hlm-select-item value="RUNNING">
                {{ t('gap-finder.backtest-run.Status.RUNNING') }}
              </hlm-select-item>
              <hlm-select-item value="DONE">
                {{ t('gap-finder.backtest-run.Status.DONE') }}
              </hlm-select-item>
              <hlm-select-item value="FAILED">
                {{ t('gap-finder.backtest-run.Status.FAILED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="currentStep"
          >
            {{ t('gap-finder.backtest-run.CurrentStep') }}
          </label>
          <input
            id="currentStep"
            [formField]="signalForm.currentStep"
            hlmInput
          />
          @for (error of signalForm.currentStep().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="error"
          >
            {{ t('gap-finder.backtest-run.Error') }}
          </label>
          <textarea
            id="error"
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
          <label
            hlmLabel
            for="startedAt"
          >
            {{ t('gap-finder.backtest-run.StartedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.startedAt"
            inputId="startedAt"
          />
          @for (error of signalForm.startedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="finishedAt"
          >
            {{ t('gap-finder.backtest-run.FinishedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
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
    status: string | null;
    currentStep: string;
    error: string;
    startedAt: string | null;
    finishedAt: string | null;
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
      status: init?.status ?? null,
      currentStep: init?.currentStep ?? '',
      error: init?.error ?? '',
      startedAt: init?.startedAt ?? null,
      finishedAt: init?.finishedAt ?? null,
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
    required(path.status);
    maxLength(path.currentStep, 64);
    required(path.startedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderBacktestRun);
    });
  }
}
