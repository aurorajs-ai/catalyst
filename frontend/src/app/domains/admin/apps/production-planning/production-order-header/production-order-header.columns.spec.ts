import { getProductionOrderHeaderStandaloneColumns } from './production-order-header.columns';

describe('getProductionOrderHeaderStandaloneColumns — weight and duration cells', () => {
  const valueOf = (id: string, row: Record<string, unknown>) => {
    const column = getProductionOrderHeaderStandaloneColumns().find(
      (c) => c.id === id,
    )! as unknown as { accessorFn: (row: Record<string, unknown>) => string };
    return column.accessorFn(row);
  };

  it.each(['totalEstimatedWeight', 'totalWeight', 'totalProcessedWeight'])(
    'renders %s as kilograms with the Kg suffix',
    (id) => {
      expect(valueOf(id, { [id]: 1500 })).toBe('1,5 Kg');
      expect(valueOf(id, { [id]: null })).toBe('');
    },
  );

  it('renders the stored seconds as HH:MM:SS', () => {
    expect(valueOf('totalDuration', { totalDuration: 90061 })).toBe('25:01:01');
    expect(valueOf('totalDuration', { totalDuration: null })).toBe('');
  });
});
