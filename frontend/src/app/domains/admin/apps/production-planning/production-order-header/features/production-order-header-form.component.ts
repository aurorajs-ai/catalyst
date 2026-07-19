/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-production-order-header-form',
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
        id="production-order-header-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="productionCenterId"
          >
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
          <label
            hlmLabel
            for="code"
          >
            {{ t('production-planning.production-order-header.Code') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="status"
          >
            {{ t('production-planning.production-order-header.Status') }}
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
                {{ t('production-planning.production-order-header.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PENDING">
                {{ t('production-planning.production-order-header.Status.PENDING') }}
              </hlm-select-item>
              <hlm-select-item value="PROVISIONED">
                {{ t('production-planning.production-order-header.Status.PROVISIONED') }}
              </hlm-select-item>
              <hlm-select-item value="CANCELLED">
                {{ t('production-planning.production-order-header.Status.CANCELLED') }}
              </hlm-select-item>
              <hlm-select-item value="IN_PROGRESS">
                {{ t('production-planning.production-order-header.Status.IN_PROGRESS') }}
              </hlm-select-item>
              <hlm-select-item value="ON_HOLD">
                {{ t('production-planning.production-order-header.Status.ON_HOLD') }}
              </hlm-select-item>
              <hlm-select-item value="DONE">
                {{ t('production-planning.production-order-header.Status.DONE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="productId"
          >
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
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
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
          <label
            hlmLabel
            for="estimatedStartDate"
          >
            {{ t('production-planning.production-order-header.EstimatedStartDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="estimatedEndDate"
          >
            {{ t('production-planning.production-order-header.EstimatedEndDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.estimatedEndDate"
            inputId="estimatedEndDate"
          />
          @for (error of signalForm.estimatedEndDate().errors(); track error.kind) {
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
            {{ t('production-planning.production-order-header.StartDate') }}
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
            {{ t('production-planning.production-order-header.EndDate') }}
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
            {{ t('production-planning.production-order-header.TotalEstimatedWeight') }}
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
            {{ t('production-planning.production-order-header.TotalWeight') }}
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
            for="totalProcessedWeight"
          >
            {{ t('production-planning.production-order-header.TotalProcessedWeight') }}
          </label>
          <input
            id="totalProcessedWeight"
            type="number"
            [formField]="signalForm.totalProcessedWeight"
            step="1"
            hlmInput
          />
          @for (error of signalForm.totalProcessedWeight().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="totalDuration"
          >
            {{ t('production-planning.production-order-header.TotalDuration') }}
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
  protected readonly productItemToString = itemLabelOf(this.productOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    productionCenterId: string | null;
    code: string;
    status: string | null;
    productId: string | null;
    estimatedStartDate: string | null;
    estimatedEndDate: string | null;
    startDate: string | null;
    endDate: string | null;
    totalEstimatedWeight: number | null;
    totalWeight: number | null;
    totalProcessedWeight: number | null;
    totalDuration: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      productionCenterId: init?.productionCenterId ?? null,
      code: init?.code ?? '',
      status: init?.status ?? null,
      productId: init?.productId ?? null,
      estimatedStartDate: init?.estimatedStartDate ?? null,
      estimatedEndDate: init?.estimatedEndDate ?? null,
      startDate: init?.startDate ?? null,
      endDate: init?.endDate ?? null,
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
      totalWeight: init?.totalWeight ?? null,
      totalProcessedWeight: init?.totalProcessedWeight ?? null,
      totalDuration: init?.totalDuration ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.productionCenterId);
    maxLength(path.code, 36);
    required(path.status);
    required(path.productId);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProductionOrderHeader);
    });
  }
}
