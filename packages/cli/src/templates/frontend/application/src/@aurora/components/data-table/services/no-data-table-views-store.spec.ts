import { firstValueFrom } from 'rxjs';
import { NoDataTableViewsStore } from './no-data-table-views-store';

describe('NoDataTableViewsStore', () => {
  const store = new NoDataTableViewsStore();
  const state = { filter: 'abc' };

  it('is not available, so the manager is not rendered', () => {
    expect(store.available).toBe(false);
  });

  it('lists no views and no active view id', async () => {
    await expect(firstValueFrom(store.list('iam.tag.list'))).resolves.toEqual({
      views: [],
      activeViewId: null,
    });
  });

  it('setActive does nothing and does not throw', () => {
    expect(() => store.setActive('iam.tag.list', 'view-1')).not.toThrow();
  });

  it.each([
    [
      'create',
      () => store.create('iam.tag.list', { name: 'v', isShared: false, tenantId: null, state }),
    ],
    ['update', () => store.update({ id: 'view-1', name: 'v', state })],
    ['delete', () => store.delete('view-1')],
  ])('%s errors naming the missing tools binding', async (_operation, call) => {
    await expect(firstValueFrom<unknown>(call())).rejects.toThrow(/tools/);
  });
});
