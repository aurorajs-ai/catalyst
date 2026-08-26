/**
 * Composable that owns the equipment × format selection wiring shared by the two twin
 * production-order-position forms (`production-order-position-form-embed.component.ts` and
 * `production-order-position-form.component.ts`) — `design.md` D4/D7, finding 3 of the fresh
 * review over `add-position-room-equipment-selectors` (D12).
 *
 * Must be called inside an Angular injection context (component field initializer or
 * constructor) — it registers an `effect()`.
 */
import { computed, effect, untracked, type Signal, type WritableSignal } from '@angular/core';
import {
  assignableEquipmentOptions,
  buildPositionEquipments,
  retainAssignableSelection,
  type AssignableEquipment,
  type AssignableEquipmentOption,
  type PositionEquipments,
} from './production-order-position.derive';

/** Raw shape of one equipment as it arrives through the `equipmentOptions` input — the
 * GraphQL-generated `ProductionPlanningEquipment` type, structurally. */
export interface EquipmentSelectionSourceEquipment {
  id: string;
  name: string;
  type: AssignableEquipment['type'];
  roomId?: string | null;
  equipmentFormats?: ({ id: string; name: string } | null)[] | null;
  processes?:
    | ({
        id: string;
        name: string;
        rowId: number;
        isWeightRequired: boolean;
        isEquipmentRequired: boolean;
      } | null)[]
    | null;
}

/** The slice of the twin forms' model this composable reads and writes. */
export interface EquipmentSelectionModel {
  equipmentSelectionKeys: string[];
  equipments: PositionEquipments | null;
}

export interface EquipmentSelectionState {
  /** Offer of equipment × format combinations for the currently selected rooms. */
  assignableEquipmentOptionsList: Signal<AssignableEquipmentOption[]>;
  /** Composes the `equipments` snapshot to send on submit (`design.md` D3/D11). */
  buildEquipmentsSnapshot: (params: {
    selectedKeys: string[];
    previous: PositionEquipments | null | undefined;
  }) => PositionEquipments;
}

function toAssignableEquipments(source: EquipmentSelectionSourceEquipment[]): AssignableEquipment[] {
  return source.map((equipment) => ({
    id: equipment.id,
    name: equipment.name,
    type: equipment.type,
    roomId: equipment.roomId ?? null,
    equipmentFormats: (equipment.equipmentFormats ?? []).flatMap((format) =>
      format ? [{ id: format.id, name: format.name }] : [],
    ),
    processes: (equipment.processes ?? []).flatMap((process) =>
      process
        ? [
            {
              id: process.id,
              name: process.name,
              rowId: process.rowId,
              isWeightRequired: process.isWeightRequired,
              isEquipmentRequired: process.isEquipmentRequired,
            },
          ]
        : [],
    ),
  }));
}

export function useEquipmentSelection<M extends EquipmentSelectionModel>(params: {
  model: WritableSignal<M>;
  roomIds: Signal<string[]>;
  equipmentOptions: Signal<EquipmentSelectionSourceEquipment[]>;
}): EquipmentSelectionState {
  const assignableEquipments = computed<AssignableEquipment[]>(() =>
    toAssignableEquipments(params.equipmentOptions()),
  );

  const assignableEquipmentOptionsList = computed(() =>
    assignableEquipmentOptions({
      equipments: assignableEquipments(),
      selectedRoomIds: params.roomIds(),
    }),
  );

  // Deselecting a room invalidates the combinations of its STATIONARY equipment; MOBILE
  // combinations and combinations of rooms still selected survive (design.md D4, D7).
  //
  // Guarded on `equipmentOptions().length` — the RAW input, not the derived offer — the same
  // precedent as `equipment-form.component.ts`'s `roomOptions().length` guard. The dialog opens
  // with `equipmentOptions` still empty (the owning list's useGraphqlGet fetch is async, D2), and
  // without this guard the effect's first run sees an empty catalog, computes an empty offer, and
  // wipes a persisted `equipmentSelectionKeys` before the fetch ever resolves — a silent
  // data-loss race on save (review finding 1). Once the catalog has actually loaded (or when a
  // production center is never known and no fetch ever fires, D5's "sin centro conocido"
  // variant), the guard opens and the invariant runs normally.
  effect(() => {
    const equipmentOptionsLoaded = params.equipmentOptions().length > 0;
    const assignableKeys = assignableEquipmentOptionsList().map((option) => option.value);
    untracked(() => {
      if (!equipmentOptionsLoaded) return;
      const kept = retainAssignableSelection({
        selectedKeys: params.model().equipmentSelectionKeys,
        assignableKeys,
      });
      if (kept.length !== params.model().equipmentSelectionKeys.length) {
        params.model.update((value) => ({ ...value, equipmentSelectionKeys: kept }));
      }
    });
  });

  function buildEquipmentsSnapshot(snapshotParams: {
    selectedKeys: string[];
    previous: PositionEquipments | null | undefined;
  }): PositionEquipments {
    return buildPositionEquipments({
      selectedKeys: snapshotParams.selectedKeys,
      equipments: assignableEquipments(),
      previous: snapshotParams.previous,
    });
  }

  return { assignableEquipmentOptionsList, buildEquipmentsSnapshot };
}
