/**
 * Pure logic for the room / equipment selectors of the production-order-position
 * dialog. No Angular imports on purpose (`design.md` D4) — this file is a plain
 * TypeScript module so its suite runs without TestBed.
 *
 * @source cliter/production-planning/production-order-position.aurora.yaml:82-108
 *   (`equipments` field description — shape of the `PositionEquipments` snapshot)
 */
// #region AI customizations — close batch action (T-194): status enum type only, not an Angular import
import { ProductionPlanningProductionOrderPositionStatusEnum } from '@src/src/app/aurora.types';
// #endregion
// #region AI customizations — events badge (T-244): event status enum, not an Angular import
import { ProductionPlanningProductionOrderPositionEventStatusEnum } from '@src/src/app/aurora.types';
// #endregion

/** One process entry as it is snapshotted into `PositionEquipmentEntry.equipmentProcesses`. */
export interface PositionEquipmentProcess {
  id: string;
  name: string;
  rowId: number;
  isWeightRequired: boolean;
  isEquipmentRequired: boolean;
}

/** One entry of the `equipments` jsonb snapshot — one per equipment+format combination. */
export interface PositionEquipmentEntry {
  equipmentId: string;
  equipmentName: string;
  equipmentFormatId: string | null;
  equipmentFormatName: string | null;
  equipmentProcesses: PositionEquipmentProcess[];
}

/** The real type of the `equipments` jsonb column. Never `any`. */
export type PositionEquipments = PositionEquipmentEntry[];

export type AssignableEquipmentType = 'MOBILE' | 'STATIONARY';

export interface AssignableEquipmentFormat {
  id: string;
  name: string;
}

export interface AssignableEquipmentProcess {
  id: string;
  name: string;
  rowId: number;
  isWeightRequired: boolean;
  isEquipmentRequired: boolean;
}

/**
 * Shape of one equipment as read from the `equipmentOptions` query (already
 * scoped server-side to the campaign's production center — see `design.md` D1).
 */
export interface AssignableEquipment {
  id: string;
  name: string;
  type: AssignableEquipmentType;
  roomId: string | null;
  equipmentFormats: AssignableEquipmentFormat[] | null;
  processes: AssignableEquipmentProcess[] | null;
}

/** One selectable option of the equipment × format multi-select. */
export interface AssignableEquipmentOption {
  value: string;
  label: string;
}

/** The only delimiter the composite key knows about — see encode/decode below. */
const EQUIPMENT_SELECTION_KEY_DELIMITER = ':';

/**
 * Encodes an equipment + format pair into the single string
 * `au-multiple-search-select` can carry as a value (`design.md` D3). The only
 * place that knows the wire representation of the composite key.
 */
export function encodeEquipmentSelectionKey(params: {
  equipmentId: string;
  equipmentFormatId: string | null;
}): string {
  return `${params.equipmentId}${EQUIPMENT_SELECTION_KEY_DELIMITER}${params.equipmentFormatId ?? ''}`;
}

/** Inverse of {@link encodeEquipmentSelectionKey}. The only place that parses the key. */
export function decodeEquipmentSelectionKey(key: string): {
  equipmentId: string;
  equipmentFormatId: string | null;
} {
  const separatorIndex = key.indexOf(EQUIPMENT_SELECTION_KEY_DELIMITER);
  const equipmentId = separatorIndex === -1 ? key : key.slice(0, separatorIndex);
  const formatPart = separatorIndex === -1 ? '' : key.slice(separatorIndex + 1);
  return { equipmentId, equipmentFormatId: formatPart === '' ? null : formatPart };
}

/**
 * Offer of equipment × format combinations assignable to the position:
 * `STATIONARY` equipment whose room is among the selected rooms, union
 * `MOBILE` equipment (already center-scoped by the query) — but only once at
 * least one room is selected (`design.md` D4 — "invalidación como un único
 * invariante"). Each equipment expands into one option per format, or a
 * single unsuffixed option when it has none.
 */
export function assignableEquipmentOptions(params: {
  equipments: AssignableEquipment[];
  selectedRoomIds: string[];
}): AssignableEquipmentOption[] {
  if (params.selectedRoomIds.length === 0) return [];

  const selectedRooms = new Set(params.selectedRoomIds);
  const offeredEquipments = params.equipments.filter((equipment) => {
    if (equipment.type === 'STATIONARY') {
      return equipment.roomId != null && selectedRooms.has(equipment.roomId);
    }
    return equipment.type === 'MOBILE';
  });

  return offeredEquipments.flatMap((equipment) => {
    const formats = equipment.equipmentFormats ?? [];
    if (formats.length === 0) {
      return [
        {
          value: encodeEquipmentSelectionKey({
            equipmentId: equipment.id,
            equipmentFormatId: null,
          }),
          label: equipment.name,
        },
      ];
    }
    return formats.map((format) => ({
      value: encodeEquipmentSelectionKey({
        equipmentId: equipment.id,
        equipmentFormatId: format.id,
      }),
      label: `${equipment.name} (${format.name})`,
    }));
  });
}

/**
 * Intersects the current selection with the currently assignable offer, by
 * composite key. Used by the invalidation effect (`design.md` D7) — the
 * effect is a cable, this is where the rule lives.
 */
export function retainAssignableSelection(params: {
  selectedKeys: string[];
  assignableKeys: string[];
}): string[] {
  const assignable = new Set(params.assignableKeys);
  return params.selectedKeys.filter((key) => assignable.has(key));
}

function projectPositionEquipmentProcess(process: {
  id: string;
  name: string;
  rowId: number;
  isWeightRequired: boolean;
  isEquipmentRequired: boolean;
}): PositionEquipmentProcess {
  return {
    id: process.id,
    name: process.name,
    rowId: process.rowId,
    isWeightRequired: process.isWeightRequired,
    isEquipmentRequired: process.isEquipmentRequired,
  };
}

function projectPositionEquipmentEntry(entry: {
  equipmentId: string;
  equipmentName: string;
  equipmentFormatId: string | null;
  equipmentFormatName: string | null;
  equipmentProcesses: {
    id: string;
    name: string;
    rowId: number;
    isWeightRequired: boolean;
    isEquipmentRequired: boolean;
  }[];
}): PositionEquipmentEntry {
  return {
    equipmentId: entry.equipmentId,
    equipmentName: entry.equipmentName,
    equipmentFormatId: entry.equipmentFormatId,
    equipmentFormatName: entry.equipmentFormatName,
    equipmentProcesses: entry.equipmentProcesses.map(projectPositionEquipmentProcess),
  };
}

/**
 * Builds the `equipments` snapshot from the current selection: one entry per
 * selected composite key. A combination that was already assigned (matched
 * by the equipment+format pair) keeps the VALUES of its previous entry
 * untouched — no process re-read, coherent with the trade-off documented in
 * @rule BR-PROD-POSITION-006 (this function is the producer of the snapshot
 * that rule's set `E` is extracted from). A combination that is new gets a
 * fresh entry composed from the equipment's current processes and format.
 *
 * Every entry — preserved or fresh — is projected field by field (an
 * explicit whitelist), never spread from the source object, so any foreign
 * key such as a stray `__typename` from an older Apollo-copied row never
 * survives a save (`design.md` D11).
 */
export function buildPositionEquipments(params: {
  selectedKeys: string[];
  equipments: AssignableEquipment[];
  previous: PositionEquipments | null | undefined;
}): PositionEquipments {
  const previousByPair = new Map<string, PositionEquipmentEntry>();
  for (const entry of params.previous ?? []) {
    previousByPair.set(
      encodeEquipmentSelectionKey({
        equipmentId: entry.equipmentId,
        equipmentFormatId: entry.equipmentFormatId,
      }),
      entry,
    );
  }

  return params.selectedKeys.flatMap((key): PositionEquipmentEntry[] => {
    const preserved = previousByPair.get(key);
    if (preserved) return [projectPositionEquipmentEntry(preserved)];

    const { equipmentId, equipmentFormatId } = decodeEquipmentSelectionKey(key);
    const equipment = params.equipments.find((item) => item.id === equipmentId);
    if (!equipment) return [];

    const format = equipmentFormatId
      ? (equipment.equipmentFormats ?? []).find((item) => item.id === equipmentFormatId)
      : null;

    return [
      projectPositionEquipmentEntry({
        equipmentId: equipment.id,
        equipmentName: equipment.name,
        equipmentFormatId: format?.id ?? null,
        equipmentFormatName: format?.name ?? null,
        equipmentProcesses: equipment.processes ?? [],
      }),
    ];
  });
}

/** Hydrates the selector's initial selection from a persisted snapshot (edit mode). */
export function initialEquipmentSelectionKeys(
  equipments: PositionEquipments | null | undefined,
): string[] {
  return (equipments ?? []).map((entry) =>
    encodeEquipmentSelectionKey({
      equipmentId: entry.equipmentId,
      equipmentFormatId: entry.equipmentFormatId,
    }),
  );
}

/**
 * Whether a fresh room/equipment catalog fetch should run for a dialog opening: only when a
 * production center is known AND it differs from the center of the last successful load. Encodes
 * two rules at once — no fetch without a known center (`design.md` — "sin centro conocido no se
 * ofrecen asignaciones"), and no REFETCH when the center did not change since the last load
 * (`design.md` D1 is "one fetch per catalog per dialog opening", which a same-center reopen does
 * not need to repeat).
 */
export function shouldLoadDialogOptions(params: {
  centerId: string | null;
  lastLoadedCenterId: string | null;
}): boolean {
  return params.centerId != null && params.centerId !== params.lastLoadedCenterId;
}

/**
 * Options to offer the dialog for a given production center: the previously fetched `items` when
 * the center is known, `[]` when it is not. Without this gate, opening a dialog whose center
 * cannot be resolved (no fetch fires, so `items` still holds a PRIOR center's catalog) would
 * offer stale rooms/equipment instead of none, violating "sin centro de producción conocido no se
 * ofrecen asignaciones".
 */
export function dialogOptionsFor<T>(params: { centerId: string | null; items: T[] }): T[] {
  return params.centerId != null ? params.items : [];
}

// #region AI customizations — close batch action (T-194)
/**
 * Whether the "Close batch" row action is offered: only while the position is `ON_HOLD` — the
 * backend (`productionPlanningCloseProductionOrderPosition`) rejects any other status with a 400,
 * mirroring `isProvisionableStatus` in `production-order-header.derive.ts`.
 */
export function isCloseableStatus(
  status: ProductionPlanningProductionOrderPositionStatusEnum | null | undefined,
): boolean {
  return status === ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD;
}
// #endregion

/**
 * One operator account as returned by the operator-accounts catalog query (design.md D1). The
 * optional fields mirror the generated GraphQL type exactly (`email?`/`name?`/`surname?`, i.e.
 * `string | null | undefined`) — the schema declares them nullable, and the codegen renders a
 * nullable non-list field as an optional property rather than `T | null`.
 */
export interface OperatorAccount {
  id: string;
  username: string;
  email?: string | null;
  name?: string | null;
  surname?: string | null;
}

/** One selectable option of the operator multi-select. */
export interface OperatorAccountOption {
  value: string;
  label: string;
}

/**
 * Maps the operator-accounts catalog to `{ value, label }[]`: `value` is the account `id`,
 * `label` is `name surname (username)` with absent segments collapsed and no double spaces — an
 * account without `name` nor `surname` still gets a non-empty, selectable label, `(username)`
 * (`design.md` D4). Null elements are discarded (the schema declares the array `Maybe`).
 */
export function operatorAccountOptions(
  accounts: (OperatorAccount | null)[],
): OperatorAccountOption[] {
  return accounts
    .filter((account) => account != null)
    .map((account) => {
      const fullName = [account.name, account.surname].filter((part) => part).join(' ');
      const label = fullName ? `${fullName} (${account.username})` : `(${account.username})`;
      return { value: account.id, label };
    });
}

/** Hydrates the operator selector's initial selection from `initial.accounts` (edit mode). */
export function initialAccountIds(
  accounts: ({ id: string } | null)[] | null | undefined,
): string[] {
  return (accounts ?? []).filter((account) => account != null).map((account) => account.id);
}

/**
 * Whether the submit payload should carry `accountIds`, and with what value — the guard shared by
 * both twin forms' `submit()` (review finding 2: previously duplicated verbatim in each). Omit
 * when the operator catalog cannot be represented: an empty catalog hides the selector
 * (`design.md` D6), so the user could not have touched this field in this submission. Hook
 * semantics treat an absent field as "do not touch the pivot" — resending a hydrated-but-
 * unverifiable selection, or an empty create-mode default, would be a silent write the user never
 * made. In create mode an empty selection is likewise omitted; in edit mode a real (possibly
 * empty, i.e. "deselect all") selection is always sent once the catalog is available.
 */
export function accountIdsPayloadPatch(params: {
  catalogAvailable: boolean;
  mode: 'new' | 'edit';
  accountIds: string[];
}): { accountIds?: string[] } {
  const shouldInclude =
    params.catalogAvailable && (params.mode === 'edit' || params.accountIds.length > 0);
  return shouldInclude ? { accountIds: params.accountIds } : {};
}

/**
 * Renders the `equipments` snapshot as the human-readable text the list's `equipments` column
 * shows — the same "equipo (formato)" composition rule `assignableEquipmentOptions` uses for its
 * option labels (D4), applied here to the PERSISTED snapshot instead of the offer. Entries are
 * joined by a comma; an entry without a format is shown with no suffix; `null`/`undefined`/`[]`
 * produce an empty string (used to be `[object Object]` — the column rendered the raw JSON array
 * via the generated `${info.getValue()}` cell before this function existed).
 */
export function formatPositionEquipmentsLabel(
  equipments: PositionEquipments | null | undefined,
): string {
  return (equipments ?? [])
    .map((entry) =>
      entry.equipmentFormatName
        ? `${entry.equipmentName} (${entry.equipmentFormatName})`
        : entry.equipmentName,
    )
    .join(', ');
}

// #region AI customizations — events badge (T-244)
/** Badge data of a lot's events: how many there are and whether one is still running. */
export interface PositionEventsSummary {
  count: number;
  hasRunning: boolean;
}

/**
 * Derives the events badge of an embedded lot row from its eager-loaded `events` relation.
 * `count` is exact because the relation is requested without a `limit`.
 */
export function summarizePositionEvents(
  events:
    | ReadonlyArray<{ status: ProductionPlanningProductionOrderPositionEventStatusEnum } | null>
    | null
    | undefined,
): PositionEventsSummary {
  const loaded = (events ?? []).filter((event) => event != null);
  return {
    count: loaded.length,
    hasRunning: loaded.some(
      (event) =>
        event.status === ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS,
    ),
  };
}
// #endregion
