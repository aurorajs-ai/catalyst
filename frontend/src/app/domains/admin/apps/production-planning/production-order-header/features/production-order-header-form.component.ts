/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DatePicker, DateTimePicker, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { KilogramsInputDirective, ProductionResultsComponent } from '../../shared';

// #region customizations — shape shared between the form model and the `hasChanges` comparison
// below, so the two cannot drift
interface ProductionOrderHeaderFormModel {
  id: string | null;
  productionCenterId: string | null;
  productId: string | null;
  estimatedStartDate: string | null;
  estimatedEndDate: string | null;
  startDate: string | null;
  endDate: string | null;
  totalEstimatedWeight: number | null;
}

function toProductionOrderHeaderFormModel(
  initial: ProductionPlanningProductionOrderHeader | null,
): ProductionOrderHeaderFormModel {
  return {
    id: initial?.id ?? null,
    productionCenterId: initial?.productionCenterId ?? null,
    productId: initial?.productId ?? null,
    estimatedStartDate: initial?.estimatedStartDate ?? null,
    estimatedEndDate: initial?.estimatedEndDate ?? null,
    startDate: initial?.startDate ?? null,
    endDate: initial?.endDate ?? null,
    totalEstimatedWeight: initial?.totalEstimatedWeight ?? null,
  };
}

// The server can serve a timestamptz as raw Postgres text ('2026-01-01 08:00:00+00') while
// au-datetime-picker writes toISOString(): the same instant in two spellings, so compare instants
function isSameInstant(a: string | null, b: string | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return new Date(a).getTime() === new Date(b).getTime();
}
// #endregion customizations

@Component({
  selector: 'au-production-order-header-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputGroupImports,
    HlmSelectImports,
    DatePicker,
    DateTimePicker,
    KilogramsInputDirective,
    ProductionResultsComponent,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="production-order-header-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-header.ProductionCenterId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.productionCenterId"
            [itemToString]="productionCenterItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="productionCenterId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of productionCenterOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.productionCenterId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-header.ProductId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.productId"
            [itemToString]="productItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="productId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of productOptions(); track option.id) {
                <hlm-select-item [value]="option.id">
                  {{ option.name }} ({{ option.reference }})
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.productId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-header.EstimatedStartDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.estimatedStartDate"
            inputId="estimatedStartDate"
          />
          @for (error of signalForm.estimatedStartDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-header.EstimatedEndDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.estimatedEndDate"
            inputId="estimatedEndDate"
          />
          @for (error of signalForm.estimatedEndDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        @if (mode() === 'edit') {
          <hlm-field class="col-span-12 md:col-span-3">
            <label hlmFieldLabel>
              {{ t('production-planning.production-order-header.StartDate') }}
            </label>
            <au-datetime-picker
              [formField]="signalForm.startDate"
              [hideTime]="true"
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
              {{ t('production-planning.production-order-header.EndDate') }}
            </label>
            <au-datetime-picker
              [formField]="signalForm.endDate"
              [hideTime]="true"
              inputId="endDate"
            />
            @for (error of signalForm.endDate().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-header.TotalEstimatedWeight') }}
          </label>
          <hlm-input-group>
            <input
              id="totalEstimatedWeight"
              type="number"
              [formField]="signalForm.totalEstimatedWeight"
              step="0.001"
              auKilogramsInput
              hlmInputGroupInput
            />
            <hlm-input-group-addon align="inline-end">
              <hlm-input-group-text>Kg</hlm-input-group-text>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.totalEstimatedWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <!-- #region customizations — production results, read-only (shared block, also consumed
             by production-order-position-form.component.ts) -->
        <production-planning-production-results
          [mode]="mode()"
          [totalWeight]="initial()?.totalWeight ?? null"
          [totalProcessedWeight]="initial()?.totalProcessedWeight ?? null"
          [totalDuration]="initial()?.totalDuration ?? null"
          translationKeyPrefix="production-planning.production-order-header"
        />
        <!-- #endregion customizations -->
      </form>
    </ng-container>
  `,
})
export class ProductionOrderHeaderFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderHeader | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ProductionPlanningProductionOrderHeader>();
  readonly cancel = output<void>();
  readonly productionCenterOptions = input<ProductionPlanningProductionCenter[]>([]);
  readonly productOptions = input<ProductionPlanningProduct[]>([]);

  protected readonly productionCenterItemToString = itemLabelOf(this.productionCenterOptions);
  protected readonly productItemToString = itemLabelOf(this.productOptions, '{name} ({reference})');

  // form
  protected readonly model = linkedSignal<ProductionOrderHeaderFormModel>(() =>
    toProductionOrderHeaderFormModel(this.initial()),
  );

  readonly signalForm = form(this.model, (path) => {
    required(path.productionCenterId);
    required(path.productId);
  });

  // #region customizations — true when the model differs from the value loaded via `initial()`.
  // Signal Forms' `dirty()` does not fit: it latches on the first edit and stays true when the
  // user reverts the field. `id` is excluded: it is never something the user edits.
  readonly hasChanges = computed<boolean>(() => {
    const loaded = toProductionOrderHeaderFormModel(this.initial());
    const current = this.model();
    return (
      current.productionCenterId !== loaded.productionCenterId ||
      current.productId !== loaded.productId ||
      current.estimatedStartDate !== loaded.estimatedStartDate ||
      current.estimatedEndDate !== loaded.estimatedEndDate ||
      !isSameInstant(current.startDate, loaded.startDate) ||
      !isSameInstant(current.endDate, loaded.endDate) ||
      current.totalEstimatedWeight !== loaded.totalEstimatedWeight
    );
  });
  // #endregion customizations

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProductionOrderHeader);
    });
  }
}
