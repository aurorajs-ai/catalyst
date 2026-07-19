/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderAiPrice } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ai-price-form',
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
        id="ai-price-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="provider"
          >
            {{ t('gap-finder.ai-price.Provider') }}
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
            {{ t('gap-finder.ai-price.Model') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="inputPerMtok"
          >
            {{ t('gap-finder.ai-price.InputPerMtok') }}
          </label>
          <input
            id="inputPerMtok"
            type="number"
            [formField]="signalForm.inputPerMtok"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.inputPerMtok().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="outputPerMtok"
          >
            {{ t('gap-finder.ai-price.OutputPerMtok') }}
          </label>
          <input
            id="outputPerMtok"
            type="number"
            [formField]="signalForm.outputPerMtok"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.outputPerMtok().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="cachedPerMtok"
          >
            {{ t('gap-finder.ai-price.CachedPerMtok') }}
          </label>
          <input
            id="cachedPerMtok"
            type="number"
            [formField]="signalForm.cachedPerMtok"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.cachedPerMtok().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="validFrom"
          >
            {{ t('gap-finder.ai-price.ValidFrom') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.validFrom"
            inputId="validFrom"
          />
          @for (error of signalForm.validFrom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AiPriceFormComponent {
  // inputs
  readonly initial = input<GapFinderAiPrice | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderAiPrice>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    provider: string;
    model: string;
    inputPerMtok: number | null;
    outputPerMtok: number | null;
    cachedPerMtok: number | null;
    validFrom: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      provider: init?.provider ?? '',
      model: init?.model ?? '',
      inputPerMtok: init?.inputPerMtok ?? null,
      outputPerMtok: init?.outputPerMtok ?? null,
      cachedPerMtok: init?.cachedPerMtok ?? null,
      validFrom: init?.validFrom ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.provider);
    maxLength(path.provider, 64);
    required(path.model);
    maxLength(path.model, 128);
    required(path.validFrom);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderAiPrice);
    });
  }
}
