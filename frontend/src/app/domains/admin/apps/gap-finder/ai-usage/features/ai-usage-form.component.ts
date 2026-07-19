/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  DateTimePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderAiUsage, type GapFinderStudyRun } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ai-usage-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DateTimePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="ai-usage-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="calledAt"
          >
            {{ t('gap-finder.ai-usage.CalledAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.calledAt"
            inputId="calledAt"
          />
          @for (error of signalForm.calledAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="provider"
          >
            {{ t('gap-finder.ai-usage.Provider') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="provider"
            aria-required="true"
            [formField]="signalForm.provider"
            hlmInput
          />
          @for (error of signalForm.provider().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="model"
          >
            {{ t('gap-finder.ai-usage.Model') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="model"
            aria-required="true"
            [formField]="signalForm.model"
            hlmInput
          />
          @for (error of signalForm.model().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="task"
          >
            {{ t('gap-finder.ai-usage.Task') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="task"
            aria-required="true"
            [formField]="signalForm.task"
            hlmInput
          />
          @for (error of signalForm.task().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="inputTokens"
          >
            {{ t('gap-finder.ai-usage.InputTokens') }}
          </label>
          <input
            id="inputTokens"
            type="number"
            [formField]="signalForm.inputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.inputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="outputTokens"
          >
            {{ t('gap-finder.ai-usage.OutputTokens') }}
          </label>
          <input
            id="outputTokens"
            type="number"
            [formField]="signalForm.outputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.outputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="cachedTokens"
          >
            {{ t('gap-finder.ai-usage.CachedTokens') }}
          </label>
          <input
            id="cachedTokens"
            type="number"
            [formField]="signalForm.cachedTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.cachedTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="costUsd"
          >
            {{ t('gap-finder.ai-usage.CostUsd') }}
          </label>
          <input
            id="costUsd"
            type="number"
            [formField]="signalForm.costUsd"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.costUsd().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="studyRunId"
          >
            {{ t('gap-finder.ai-usage.StudyRunId') }}
          </label>
          <aurora-grid-select-element
            [inputId]="'studyRunId'"
            [formField]="signalForm.studyRunId"
            [options]="studyRunOptions()"
            [columns]="studyRunColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.ai-usage.StudyRunId')"
          />
          @for (error of signalForm.studyRunId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="promptVersion"
          >
            {{ t('gap-finder.ai-usage.PromptVersion') }}
          </label>
          <input
            id="promptVersion"
            [formField]="signalForm.promptVersion"
            hlmInput
          />
          @for (error of signalForm.promptVersion().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AiUsageFormComponent {
  // inputs
  readonly initial = input<GapFinderAiUsage | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderAiUsage>();
  readonly cancel = output<void>();
  readonly studyRunOptions = input<GapFinderStudyRun[]>([]);
  readonly studyRunColumns = input<DataTableColumnDef<GapFinderStudyRun>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    calledAt: string | null;
    provider: string;
    model: string;
    task: string;
    inputTokens: number | null;
    outputTokens: number | null;
    cachedTokens: number | null;
    costUsd: number | null;
    studyRunId: string | null;
    promptVersion: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      calledAt: init?.calledAt ?? null,
      provider: init?.provider ?? '',
      model: init?.model ?? '',
      task: init?.task ?? '',
      inputTokens: init?.inputTokens ?? null,
      outputTokens: init?.outputTokens ?? null,
      cachedTokens: init?.cachedTokens ?? null,
      costUsd: init?.costUsd ?? null,
      studyRunId: init?.studyRunId ?? null,
      promptVersion: init?.promptVersion ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.calledAt);
    required(path.provider);
    maxLength(path.provider, 64);
    required(path.model);
    maxLength(path.model, 128);
    required(path.task);
    maxLength(path.task, 64);
    maxLength(path.promptVersion, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderAiUsage);
    });
  }
}
