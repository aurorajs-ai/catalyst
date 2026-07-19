/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderAiTaskConfig } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ai-task-config-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="ai-task-config-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="task"
          >
            {{ t('gap-finder.ai-task-config.Task') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="provider"
          >
            {{ t('gap-finder.ai-task-config.Provider') }}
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
            {{ t('gap-finder.ai-task-config.Model') }}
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
      </form>
    </ng-container>
  `,
})
export class AiTaskConfigFormComponent {
  // inputs
  readonly initial = input<GapFinderAiTaskConfig | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderAiTaskConfig>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    task: string;
    provider: string;
    model: string;
    params: string | null;
    fallback: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      task: init?.task ?? '',
      provider: init?.provider ?? '',
      model: init?.model ?? '',
      params: init?.params ?? null,
      fallback: init?.fallback ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.task);
    maxLength(path.task, 64);
    required(path.provider);
    maxLength(path.provider, 64);
    required(path.model);
    maxLength(path.model, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderAiTaskConfig);
    });
  }
}
