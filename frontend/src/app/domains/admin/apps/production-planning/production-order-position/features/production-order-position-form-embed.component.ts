/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, submit } from '@angular/forms/signals';
import { DatePicker, toWireDate, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-production-order-position-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="production-order-position-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position.Batch') }}
          </label>
          <input
            id="batch"
            [formField]="signalForm.batch"
            hlmInput
          />
          @for (error of signalForm.batch().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position.StartDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.startDate"
            inputId="startDate"
          />
          @for (error of signalForm.startDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position.EndDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.endDate"
            inputId="endDate"
          />
          @for (error of signalForm.endDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position.TotalEstimatedWeight') }}
          </label>
          <input
            id="totalEstimatedWeight"
            type="number"
            [formField]="signalForm.totalEstimatedWeight"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalEstimatedWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ProductionOrderPositionFormEmbedComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderPosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<ProductionPlanningProductionOrderPosition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    batch: string;
    roomIds: string[];
    equipments: string | null;
    startDate: string | null;
    endDate: string | null;
    totalEstimatedWeight: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      batch: init?.batch ?? '',
      roomIds: init?.roomIds ?? [],
      equipments: init?.equipments ?? null,
      startDate: toWireDate(init?.startDate),
      endDate: toWireDate(init?.endDate),
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.batch, 64);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        productionOrderHeaderId: this.parentValue(),
      } as unknown as ProductionPlanningProductionOrderPosition;
      this.save.emit(payload);
    });
  }
}
