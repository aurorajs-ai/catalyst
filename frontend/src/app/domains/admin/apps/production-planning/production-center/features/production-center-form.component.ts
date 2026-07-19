/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type ProductionPlanningProductionCenter } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-production-center-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="production-center-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('production-planning.production-center.Name') }}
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
      </form>
    </ng-container>
  `,
})
export class ProductionCenterFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionCenter | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ProductionPlanningProductionCenter>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 255);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProductionCenter);
    });
  }
}
