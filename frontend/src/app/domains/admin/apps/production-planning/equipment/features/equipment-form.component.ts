/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { Component, computed, effect, input, linkedSignal, output, untracked } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-equipment-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <form
        id="equipment-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('production-planning.equipment.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.equipment.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('production-planning.equipment.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="MOBILE">
                {{ t('production-planning.equipment.Type.MOBILE') }}
              </hlm-select-item>
              <hlm-select-item value="STATIONARY">
                {{ t('production-planning.equipment.Type.STATIONARY') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('production-planning.equipment.ProcessIds') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select-multiple
            [formField]="signalForm.processIds"
            [itemToString]="processItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="processIds"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  <span class="truncate">{{ processItemToString(values[0]) }}</span>
                  @if (values.length > 1) {
                    <span class="shrink-0">(+{{ values.length - 1 }})</span>
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of processOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.processIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('production-planning.equipment.ProductionCenterId') }}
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

        @if (signalForm.type().value() !== 'MOBILE' && filteredRoomOptions().length > 0) {
          <hlm-field class="col-span-12 md:col-span-8">
            <label hlmFieldLabel>
              {{ t('production-planning.equipment.RoomId') }}
            </label>
            <hlm-select
              [formField]="signalForm.roomId"
              [itemToString]="roomItemToString"
            >
              <hlm-select-trigger
                class="w-full"
                buttonId="roomId"
              >
                <hlm-select-value placeholder="{{ t('Select') }}" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (option of filteredRoomOptions(); track option.id) {
                  <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
            @for (error of signalForm.roomId().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }
      </form>
    </ng-container>
  `,
})
export class EquipmentFormComponent {
  // inputs
  readonly initial = input<ProductionPlanningEquipment | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ProductionPlanningEquipment>();
  readonly cancel = output<void>();
  readonly processOptions = input<ProductionPlanningProcess[]>([]);
  readonly productionCenterOptions = input<ProductionPlanningProductionCenter[]>([]);
  readonly roomOptions = input<ProductionPlanningRoom[]>([]);

  protected readonly processItemToString = itemLabelOf(this.processOptions);
  protected readonly productionCenterItemToString = itemLabelOf(this.productionCenterOptions);
  protected readonly roomItemToString = itemLabelOf(this.roomOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    type: string | null;
    processIds: string[];
    productionCenterId: string | null;
    roomId: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      type: init?.type ?? null,
      processIds: (init?.processes ?? []).flatMap((item) => (item?.id ? [item.id] : [])),
      productionCenterId: init?.productionCenterId ?? null,
      roomId: init?.roomId ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 255);
    required(path.type);
    required(path.processIds);
    minLength(path.processIds, 1);
    required(path.productionCenterId);
  });

  // #region AI customizations
  // rooms depend on the selected production center: no center -> no options
  protected readonly filteredRoomOptions = computed(() => {
    const productionCenterId = this.signalForm.productionCenterId().value();
    if (!productionCenterId) return [];
    return this.roomOptions().filter((room) => room.productionCenterId === productionCenterId);
  });

  constructor() {
    // changing the production center invalidates a room that belongs to another center
    effect(() => {
      const productionCenterId = this.signalForm.productionCenterId().value();
      untracked(() => {
        const roomId = this.model().roomId;
        if (!roomId || !this.roomOptions().length) return;
        const room = this.roomOptions().find((option) => option.id === roomId);
        if (room?.productionCenterId !== productionCenterId) {
          this.model.update((value) => ({ ...value, roomId: null }));
        }
      });
    });

    // mobile equipment has no room: the hidden selector must not keep a stale value;
    // markAsDirty lets a record saved as MOBILE with a room persist the correction on load
    effect(() => {
      const type = this.signalForm.type().value();
      untracked(() => {
        if (type === 'MOBILE' && this.model().roomId) {
          this.model.update((value) => ({ ...value, roomId: null }));
          this.signalForm.roomId().markAsDirty();
        }
      });
    });
  }
  // #endregion

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ProductionPlanningEquipment);
    });
  }
}
