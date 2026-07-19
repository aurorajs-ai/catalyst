/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type GapFinderIngestionQuarantine } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ingestion-quarantine-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="ingestion-quarantine-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="source"
          >
            {{ t('gap-finder.ingestion-quarantine.Source') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="source"
            aria-required="true"
            [formField]="signalForm.source"
            hlmInput
          />
          @for (error of signalForm.source().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="ruleViolated"
          >
            {{ t('gap-finder.ingestion-quarantine.RuleViolated') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="ruleViolated"
            aria-required="true"
            [formField]="signalForm.ruleViolated"
            hlmInput
          />
          @for (error of signalForm.ruleViolated().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-12">
          <label
            class="flex items-center"
            hlmLabel
            for="isResolved"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isResolved"
              inputId="isResolved"
            />
            {{ t('gap-finder.ingestion-quarantine.IsResolved') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class IngestionQuarantineFormComponent {
  // inputs
  readonly initial = input<GapFinderIngestionQuarantine | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderIngestionQuarantine>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    source: string;
    payload: string | null;
    ruleViolated: string;
    isResolved: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      source: init?.source ?? '',
      payload: init?.payload ?? null,
      ruleViolated: init?.ruleViolated ?? '',
      isResolved: init?.isResolved ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.source);
    maxLength(path.source, 64);
    required(path.payload);
    required(path.ruleViolated);
    maxLength(path.ruleViolated, 255);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderIngestionQuarantine);
    });
  }
}
