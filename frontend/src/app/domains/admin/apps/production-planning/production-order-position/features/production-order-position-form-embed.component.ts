/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, submit } from '@angular/forms/signals';
import {
  DatePicker,
  MultipleSearchSelect,
  ToOptionsPipe,
  toWireDate,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningProductionOrderPosition,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
// #region AI customizations — pure combination/snapshot logic (design.md D4) + shared
// equipment-selection wiring (design.md D12, review finding 3)
import {
  initialEquipmentSelectionKeys,
  type PositionEquipments,
} from '../data-access/production-order-position.derive';
import { useEquipmentSelection } from '../data-access/use-equipment-selection';
// #endregion

@Component({
  selector: 'au-production-order-position-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    DatePicker,
    MultipleSearchSelect,
    ToOptionsPipe,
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
        <hlm-field class="col-span-12 md:col-span-5">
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

        <!-- #region AI customizations — room / equipment × format selectors (design.md, spec.md) -->
        <!-- no known production center -> roomOptions() stays empty and the selector is omitted
             entirely (requirement "Sin centro de producción conocido no se ofrecen asignaciones"),
             mirroring the roomOptions gate in equipment-form.component.ts -->
        @if (roomOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('production-planning.production-order-position.RoomIds') }}
            </label>
            <au-multiple-search-select
              [formField]="signalForm.roomIds"
              [options]="roomOptions() | toOptions: '{name}'"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
              inputId="roomIds"
            />
            @for (error of signalForm.roomIds().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }

        @if (signalForm.roomIds().value().length > 0) {
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('production-planning.production-order-position.Equipments') }}
            </label>
            <au-multiple-search-select
              [formField]="signalForm.equipmentSelectionKeys"
              [options]="assignableEquipmentOptionsList()"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
              inputId="equipmentSelectionKeys"
            />
            @for (error of signalForm.equipmentSelectionKeys().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }
        <!-- #endregion -->
      </form>
    </ng-container>
  `,
})
export class ProductionOrderPositionFormEmbedComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderPosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();
  // #region AI customizations — option sources loaded by the owning list (design.md D2)
  readonly roomOptions = input<ProductionPlanningRoom[]>([]);
  readonly equipmentOptions = input<ProductionPlanningEquipment[]>([]);
  // #endregion

  // outputs
  readonly save = output<ProductionPlanningProductionOrderPosition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    batch: string;
    roomIds: string[];
    // #region AI customizations — equipmentSelectionKeys is an auxiliary field (design.md D3): it
    // is what the selector binds to; `equipments` keeps the real jsonb snapshot type.
    equipmentSelectionKeys: string[];
    equipments: PositionEquipments | null;
    // #endregion
    startDate: string | null;
    endDate: string | null;
    totalEstimatedWeight: number | null;
  }>(() => {
    const init = this.initial();
    const equipments = (init?.equipments as PositionEquipments | null | undefined) ?? null;
    return {
      id: init?.id ?? null,
      batch: init?.batch ?? '',
      roomIds: init?.roomIds ?? [],
      equipmentSelectionKeys: initialEquipmentSelectionKeys(equipments),
      equipments,
      startDate: toWireDate(init?.startDate),
      endDate: toWireDate(init?.endDate),
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.batch, 64);
  });

  // #region AI customizations — combination offer + invalidation cascade, shared with the
  // standalone form (design.md D4, D7, D12)
  private readonly equipmentSelection = useEquipmentSelection({
    model: this.model,
    roomIds: computed(() => this.signalForm.roomIds().value()),
    equipmentOptions: this.equipmentOptions,
  });
  protected readonly assignableEquipmentOptionsList =
    this.equipmentSelection.assignableEquipmentOptionsList;
  // #endregion

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      // #region AI customizations — compose the equipments snapshot, drop the auxiliary key (design.md D3)
      const { equipmentSelectionKeys, ...rest } = this.model();
      const payload = {
        ...rest,
        equipments: this.equipmentSelection.buildEquipmentsSnapshot({
          selectedKeys: equipmentSelectionKeys,
          previous: rest.equipments,
        }),
        productionOrderHeaderId: this.parentValue(),
      } as unknown as ProductionPlanningProductionOrderPosition;
      // #endregion
      this.save.emit(payload);
    });
  }
}
