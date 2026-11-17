import {
  aggregateWeightByProcess,
  type PositionEventWeightRow,
} from './planner-process-weights.derive';

function row(
  processId: string,
  totalWeight: number | null,
  name = processId,
): PositionEventWeightRow {
  return { processId, totalWeight, process: { name } };
}

describe('aggregateWeightByProcess', () => {
  it('should sum the weight of events that share a process', () => {
    expect(aggregateWeightByProcess([row('p1', 1000, 'Moler'), row('p1', 2500, 'Moler')])).toEqual([
      { processId: 'p1', name: 'Moler', weightGrams: 3500 },
    ]);
  });

  it('should keep one row per process', () => {
    const result = aggregateWeightByProcess([
      row('p1', 1000, 'Moler'),
      row('p2', 400, 'Compactar'),
      row('p1', 1, 'Moler'),
    ]);
    expect(result.map((r) => [r.processId, r.weightGrams])).toEqual([
      ['p2', 400],
      ['p1', 1001],
    ]);
  });

  it('should drop processes whose summed weight is zero or whose weights are null', () => {
    expect(
      aggregateWeightByProcess([row('p1', null), row('p2', 0), row('p3', null), row('p3', 0)]),
    ).toEqual([]);
  });

  it('should ignore null weights but keep the process when another event has weight', () => {
    expect(aggregateWeightByProcess([row('p1', null, 'A'), row('p1', 300, 'A')])).toEqual([
      { processId: 'p1', name: 'A', weightGrams: 300 },
    ]);
  });

  it('should order rows by process name', () => {
    const result = aggregateWeightByProcess([
      row('p1', 1, 'Moler'),
      row('p2', 1, 'Compactar'),
      row('p3', 1, 'Pesada inicial'),
    ]);
    expect(result.map((r) => r.name)).toEqual(['Compactar', 'Moler', 'Pesada inicial']);
  });

  it('should group the events of deleted processes in one last row with no name', () => {
    const deleted = (processId: string, totalWeight: number | null): PositionEventWeightRow => ({
      processId,
      totalWeight,
      process: null,
    });
    expect(
      aggregateWeightByProcess([
        deleted('gone-1', 600),
        row('p1', 100, 'Moler'),
        deleted('gone-2', 400),
        deleted('gone-2', null),
      ]),
    ).toEqual([
      { processId: 'p1', name: 'Moler', weightGrams: 100 },
      { processId: null, name: null, weightGrams: 1000 },
    ]);
  });

  it('should return an empty list for no events', () => {
    expect(aggregateWeightByProcess([])).toEqual([]);
  });
});
