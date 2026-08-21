/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DatePicker, itemLabelOf, toWireDate, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { formatGramsAsKilograms, formatSecondsAsHms, KilogramsInputDirective } from '../../shared';

// #region customizations — production results, read-only
/** Shown when the backend has not written the value yet; a zero would read as a real measurement. */
const EMPTY_RESULT = '\u2014';

function kilogramsLabel(grams: number | null | undefined): string {
  return grams == null ? EMPTY_RESULT : `${formatGramsAsKilograms(grams)} Kg`;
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
    KilogramsInputDirective,
    NgIcon,
    HlmTooltipImports,
  ],
  providers: [provideTranslocoScope('production-planning'), provideIcons({ lucideInfo })],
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
              {{ t('production-planning.production-order-header.EndDate') }}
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

        <!-- #region customizations -->
        @if (mode() === 'edit') {
          <div class="col-span-12 mt-1 flex items-center gap-3">
            <span class="text-muted-foreground shrink-0 text-xs font-medium">
              {{ t('production-planning.production-order-header.ProductionResults') }}
            </span>
            <span class="bg-border h-px flex-1"></span>
          </div>

          <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
            <span class="text-muted-foreground flex items-center gap-1 text-xs">
              {{ t('production-planning.production-order-header.TotalWeight') }}
              <!-- tabindex + aria-label: the explanation must reach the keyboard and the screen
                   reader, not the mouse pointer alone. -->
              <span
                tabindex="0"
                class="inline-flex cursor-help"
                [attr.aria-label]="t('production-planning.production-order-header.TotalWeightHint')"
                [hlmTooltip]="t('production-planning.production-order-header.TotalWeightHint')"
              >
                <ng-icon
                  name="lucideInfo"
                  class="text-[length:--spacing(3.5)]"
                />
              </span>
            </span>
            <span
              data-testid="total-weight"
              class="text-sm font-medium"
            >
              {{ totalWeightLabel() }}
            </span>
          </div>

          <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
            <span class="text-muted-foreground flex items-center gap-1 text-xs">
              {{ t('production-planning.production-order-header.TotalProcessedWeight') }}
              <!-- tabindex + aria-label: the explanation must reach the keyboard and the screen
                   reader, not the mouse pointer alone. -->
              <span
                tabindex="0"
                class="inline-flex cursor-help"
                [attr.aria-label]="
                  t('production-planning.production-order-header.TotalProcessedWeightHint')
                "
                [hlmTooltip]="
                  t('production-planning.production-order-header.TotalProcessedWeightHint')
                "
              >
                <ng-icon
                  name="lucideInfo"
                  class="text-[length:--spacing(3.5)]"
                />
              </span>
            </span>
            <span
              data-testid="total-processed-weight"
              class="text-sm font-medium"
            >
              {{ totalProcessedWeightLabel() }}
            </span>
          </div>

          <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
            <span class="text-muted-foreground text-xs">
              {{ t('production-planning.production-order-header.TotalDuration') }}
            </span>
            <span
              data-testid="total-duration"
              class="text-sm font-medium"
            >
              {{ totalDurationLabel() }}
            </span>
          </div>
        }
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

  // #region customizations — the three results are `readonly` in the schema: displayed, never edited
  protected readonly totalWeightLabel = computed(() => kilogramsLabel(this.initial()?.totalWeight));
  protected readonly totalProcessedWeightLabel = computed(() =>
    kilogramsLabel(this.initial()?.totalProcessedWeight),
  );
  protected readonly totalDurationLabel = computed(() => {
    const seconds = this.initial()?.totalDuration;
    return seconds == null ? EMPTY_RESULT : formatSecondsAsHms(seconds);
  });
  // #endregion customizations

  protected readonly productionCenterItemToString = itemLabelOf(this.productionCenterOptions);
  protected readonly productItemToString = itemLabelOf(this.productOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    productionCenterId: string | null;
    productId: string | null;
    estimatedStartDate: string | null;
    estimatedEndDate: string | null;
    startDate: string | null;
    endDate: string | null;
    totalEstimatedWeight: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      productionCenterId: init?.productionCenterId ?? null,
      productId: init?.productId ?? null,
      estimatedStartDate: toWireDate(init?.estimatedStartDate),
      estimatedEndDate: toWireDate(init?.estimatedEndDate),
      startDate: toWireDate(init?.startDate),
      endDate: toWireDate(init?.endDate),
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.productionCenterId);
    required(path.productId);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningProductionOrderHeader);
    });
  }
}
