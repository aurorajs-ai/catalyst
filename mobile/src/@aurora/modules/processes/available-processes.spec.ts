import { availableProcesses, ProcessDescriptor } from './process-descriptor';

const process = (id: string, permissions: string[]): ProcessDescriptor => ({
  id,
  route: `/${id}`,
  titleKey: `processes.${id}`,
  icon: 'data:image/svg+xml;utf8,<svg/>',
  permissions,
});

describe('availableProcesses', () => {
  const resolution = process('resolution', ['item.get', 'item.update', 'state.get']);
  const inventory = process('inventory', ['stock.get']);

  it('offers nothing to an account without permissions', () => {
    expect(availableProcesses([resolution, inventory], [])).toEqual([]);
  });

  it('offers the process whose permissions the account holds', () => {
    const available = availableProcesses(
      [resolution, inventory],
      ['item.get', 'item.update', 'state.get'],
    );

    expect(available).toEqual([resolution]);
  });

  it('offers several processes, in the order they were declared', () => {
    const available = availableProcesses(
      [resolution, inventory],
      ['stock.get', 'state.get', 'item.update', 'item.get'],
    );

    expect(available.map((entry) => entry.id)).toEqual(['resolution', 'inventory']);
  });

  it('requires every permission of a process, not just one of them', () => {
    expect(availableProcesses([resolution], ['item.get', 'item.update'])).toEqual([]);
  });

  it('does not match a permission that only starts like the required one', () => {
    expect(availableProcesses([inventory], ['stock.get.all'])).toEqual([]);
  });
});
