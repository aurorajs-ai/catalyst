import {
  autoSelectedEquipmentId,
  compatibleEquipments,
  parsePositionEquipments,
  type PositionEquipmentEntry,
} from './event-form.derive';

const entry = (
  equipmentId: string,
  processIds: string[],
  extras: Partial<PositionEquipmentEntry> = {},
): PositionEquipmentEntry => ({
  equipmentId,
  equipmentName: `Equipment ${equipmentId}`,
  equipmentFormatId: null,
  equipmentFormatName: null,
  equipmentProcesses: processIds.map((id) => ({ id, name: `Process ${id}` })),
  ...extras,
});

describe('parsePositionEquipments', () => {
  it('should return the array as-is when the snapshot is a valid array', () => {
    const snapshot = [entry('eq1', ['p1'])];
    expect(parsePositionEquipments(snapshot)).toEqual(snapshot);
  });

  it('should return [] for null/undefined snapshots', () => {
    expect(parsePositionEquipments(null)).toEqual([]);
    expect(parsePositionEquipments(undefined)).toEqual([]);
  });

  it('should return [] for a non-array snapshot (defensive against malformed jsonb)', () => {
    expect(parsePositionEquipments({ not: 'an array' })).toEqual([]);
    expect(parsePositionEquipments('oops')).toEqual([]);
  });
});

describe('compatibleEquipments', () => {
  const equipments = [entry('eq1', ['p1', 'p2']), entry('eq2', ['p2']), entry('eq3', [])];

  it('should return [] when no process is selected', () => {
    expect(compatibleEquipments(equipments, null)).toEqual([]);
  });

  it('should return only the equipments whose snapshot processes include the selected process', () => {
    expect(compatibleEquipments(equipments, 'p2').map((e) => e.equipmentId)).toEqual([
      'eq1',
      'eq2',
    ]);
    expect(compatibleEquipments(equipments, 'p1').map((e) => e.equipmentId)).toEqual(['eq1']);
  });

  it('should return [] when no equipment matches the process', () => {
    expect(compatibleEquipments(equipments, 'p99')).toEqual([]);
  });

  it('should tolerate entries with missing equipmentProcesses', () => {
    const broken = [{ ...entry('eq1', []), equipmentProcesses: undefined } as unknown as PositionEquipmentEntry];
    expect(compatibleEquipments(broken, 'p1')).toEqual([]);
  });
});

describe('autoSelectedEquipmentId', () => {
  it('should auto-select when exactly one equipment is compatible', () => {
    expect(autoSelectedEquipmentId([entry('eq1', ['p1'])])).toBe('eq1');
  });

  it('should not auto-select when zero or multiple equipments are compatible', () => {
    expect(autoSelectedEquipmentId([])).toBeNull();
    expect(autoSelectedEquipmentId([entry('eq1', ['p1']), entry('eq2', ['p1'])])).toBeNull();
  });
});
