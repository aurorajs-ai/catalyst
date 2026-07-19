/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type ProductionPlanningProcess } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-process-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="process-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('production-planning.process.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isWeightRequired"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isWeightRequired"
              inputId="isWeightRequired"
            />
            {{ t('production-planning.process.IsWeightRequired') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-9">
          <label
            class="flex items-center"
            hlmLabel
            for="isEquipmentRequired"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isEquipmentRequired"
              inputId="isEquipmentRequired"
            />
            {{ t('production-planning.process.IsEquipmentRequired') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ProcessFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProcess | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ProductionPlanningProcess>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    isWeightRequired: boolean;
    isEquipmentRequired: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      isWeightRequired: init?.isWeightRequired ?? false,
      isEquipmentRequired: init?.isEquipmentRequired ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 255);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProcess);
    });
  }
}
