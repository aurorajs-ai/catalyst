/**
 * Shape of one entry of the `production-order-position.equipments` jsonb
 * SNAPSHOT (copied from `equipment.processes` at assignment time, NOT
 * resynced — see the domain note in production-order-position.aurora.yaml).
 */
export interface PositionEquipmentEntry {
  equipmentId: string;
  equipmentName: string;
  equipmentFormatId: string | null;
  equipmentFormatName: string | null;
  equipmentProcesses: Array<{ id: string; name: string }>;
}

/** Defensive parse of the raw jsonb value — malformed/missing snapshots become []. */
export function parsePositionEquipments(snapshot: unknown): PositionEquipmentEntry[] {
  if (!Array.isArray(snapshot)) return [];
  return snapshot as PositionEquipmentEntry[];
}

/** Equipments of the snapshot whose `equipmentProcesses` include the selected process. */
export function compatibleEquipments(
  equipments: PositionEquipmentEntry[],
  processId: string | null,
): PositionEquipmentEntry[] {
  if (!processId) return [];
  return equipments.filter((entry) =>
    entry.equipmentProcesses?.some((process) => process?.id === processId),
  );
}

/** Auto-select rule: exactly one compatible equipment -> its id; otherwise null. */
export function autoSelectedEquipmentId(compatible: PositionEquipmentEntry[]): string | null {
  return compatible.length === 1 ? compatible[0].equipmentId : null;
}
