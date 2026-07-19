/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-production-order-position-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('production-planning.production-order-position.Status') }}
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
                {{ t('production-planning.production-order-position.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PENDING">
                {{ t('production-planning.production-order-position.Status.PENDING') }}
              </hlm-select-item>
              <hlm-select-item value="IN_PROGRESS">
                {{ t('production-planning.production-order-position.Status.IN_PROGRESS') }}
              </hlm-select-item>
              <hlm-select-item value="ON_HOLD">
                {{ t('production-planning.production-order-position.Status.ON_HOLD') }}
              </hlm-select-item>
              <hlm-select-item value="DONE">
                {{ t('production-planning.production-order-position.Status.DONE') }}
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
            for="code"
          >
            {{ t('production-planning.production-order-position.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="batch"
          >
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
          <label
            hlmLabel
            for="startDate"
          >
            {{ t('production-planning.production-order-position.StartDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="endDate"
          >
            {{ t('production-planning.production-order-position.EndDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="totalEstimatedWeight"
          >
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalWeight"
          >
            {{ t('production-planning.production-order-position.TotalWeight') }}
          </label>
          <input
            id="totalWeight"
            type="number"
            [formField]="signalForm.totalWeight"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalKilosProcessed"
          >
            {{ t('production-planning.production-order-position.TotalKilosProcessed') }}
          </label>
          <input
            id="totalKilosProcessed"
            type="number"
            [formField]="signalForm.totalKilosProcessed"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalKilosProcessed().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="totalDuration"
          >
            {{ t('production-planning.production-order-position.TotalDuration') }}
          </label>
          <input
            id="totalDuration"
            type="number"
            [formField]="signalForm.totalDuration"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalDuration().errors(); track error.kind) {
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
    status: string | null;
    code: string;
    batch: string;
    roomIds: string[];
    equipments: string | null;
    startDate: string | null;
    endDate: string | null;
    totalEstimatedWeight: number | null;
    totalWeight: number | null;
    totalKilosProcessed: number | null;
    totalDuration: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      status: init?.status ?? null,
      code: init?.code ?? '',
      batch: init?.batch ?? '',
      roomIds: init?.roomIds ?? [],
      equipments: init?.equipments ?? null,
      startDate: init?.startDate ?? null,
      endDate: init?.endDate ?? null,
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
      totalWeight: init?.totalWeight ?? null,
      totalKilosProcessed: init?.totalKilosProcessed ?? null,
      totalDuration: init?.totalDuration ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.status);
    maxLength(path.code, 36);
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
