/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, submit } from '@angular/forms/signals';
import {
  DateTimePicker,
  MultipleSearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningProductionOrderPosition,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { KilogramsInputDirective, ProductionResultsComponent } from '../../shared';
// #region AI customizations — pure combination/snapshot logic (design.md D4) + shared
// equipment-selection wiring (design.md D12, review finding 3)
import {
  accountIdsPayloadPatch,
  initialAccountIds,
  initialEquipmentSelectionKeys,
  type OperatorAccountOption,
  type PositionEquipments,
} from '../data-access/production-order-position.derive';
import { useEquipmentSelection } from '../data-access/use-equipment-selection';
// #endregion

@Component({
  selector: 'au-production-order-position-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    KilogramsInputDirective,
    DateTimePicker,
    MultipleSearchSelect,
    ToOptionsPipe,
    ProductionResultsComponent,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="production-order-position-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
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
          <au-datetime-picker
            [formField]="signalForm.startDate"
            inputId="startDate"
            [hideTime]="true"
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
          <au-datetime-picker
            [formField]="signalForm.endDate"
            inputId="endDate"
            [hideTime]="true"
          />
          @for (error of signalForm.endDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('production-planning.production-order-position.TotalEstimatedWeight') }}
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

        <!-- #region AI customizations — operator selector (add-position-operator-selector, design.md D6, D8) -->
        <!-- empty operator catalog -> operatorOptions() stays empty and the selector is omitted
             entirely (requirement "Sin catálogo de operarios no se ofrece la selección") -->
        @if (operatorOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-12">
            <label hlmFieldLabel>
              {{ t('production-planning.production-order-position.Accounts') }}
            </label>
            <au-multiple-search-select
              [formField]="signalForm.accountIds"
              [options]="operatorOptions()"
              [placeholder]="t('Select')"
              [emptyMessage]="t('NoResults')"
              inputId="accountIds"
            />
            @for (error of signalForm.accountIds().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }
        <!-- #endregion -->

        <!-- #region AI customizations — production results, read-only (shared block, also consumed
             by production-order-header-form.component.ts) -->
        <production-planning-production-results
          [mode]="mode()"
          [totalWeight]="initial()?.totalWeight ?? null"
          [totalProcessedWeight]="initial()?.totalProcessedWeight ?? null"
          [totalDuration]="initial()?.totalDuration ?? null"
          translationKeyPrefix="production-planning.production-order-position"
        />
        <!-- #endregion -->
      </form>
    </ng-container>
  `,
})
export class ProductionOrderPositionFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningProductionOrderPosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();
  // #region AI customizations — option sources loaded by the owning list (design.md D2)
  readonly roomOptions = input<ProductionPlanningRoom[]>([]);
  readonly equipmentOptions = input<ProductionPlanningEquipment[]>([]);
  // #endregion
  // #region AI customizations — operator options loaded by the owning list (add-position-operator-selector, design.md D2)
  readonly operatorOptions = input<OperatorAccountOption[]>([]);
  // #endregion

  // outputs
  readonly save = output<ProductionPlanningProductionOrderPosition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    productionOrderHeaderId: string | null;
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
    // #region AI customizations — accountIds IS a contract field (design.md D3), unlike the
    // auxiliary equipmentSelectionKeys: it's sent to the API when the form can represent it, and
    // omitted otherwise (design.md D3.1 — empty-catalog guard, see submit()).
    accountIds: string[];
    // #endregion
  }>(() => {
    const init = this.initial();
    const equipments = (init?.equipments as PositionEquipments | null | undefined) ?? null;
    return {
      id: init?.id ?? null,
      productionOrderHeaderId: init?.productionOrderHeaderId ?? null,
      batch: init?.batch ?? '',
      roomIds: init?.roomIds ?? [],
      equipmentSelectionKeys: initialEquipmentSelectionKeys(equipments),
      equipments,
      startDate: init?.startDate ?? null,
      endDate: init?.endDate ?? null,
      totalEstimatedWeight: init?.totalEstimatedWeight ?? null,
      accountIds: initialAccountIds(init?.accounts),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.batch, 64);
  });

  // #region AI customizations — combination offer + invalidation cascade, shared with the
  // embedded form (design.md D4, D7, D12)
  private readonly equipmentSelection = useEquipmentSelection({
    model: this.model,
    roomIds: computed(() => this.signalForm.roomIds().value()),
    equipmentOptions: this.equipmentOptions,
  });
  protected readonly assignableEquipmentOptionsList =
    this.equipmentSelection.assignableEquipmentOptionsList;
  // #endregion

  submit(): void {
    submit(this.signalForm, async () => {
      // #region AI customizations — compose the equipments snapshot, drop the auxiliary key (design.md D3)
      const { equipmentSelectionKeys, accountIds, ...rest } = this.model();
      const payload = {
        ...rest,
        equipments: this.equipmentSelection.buildEquipmentsSnapshot({
          selectedKeys: equipmentSelectionKeys,
          previous: rest.equipments,
        }),
        // Payload-shaping guard extracted to `production-order-position.derive.ts` (review finding
        // 2) — same rule as the embedded twin, kept in lockstep (design.md D10); the justification
        // now lives once, on `accountIdsPayloadPatch`.
        ...accountIdsPayloadPatch({
          catalogAvailable: this.operatorOptions().length > 0,
          mode: this.mode(),
          accountIds,
        }),
      } as unknown as ProductionPlanningProductionOrderPosition;
      // #endregion
      this.save.emit(payload);
    });
  }
}
