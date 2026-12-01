import { firstValueFrom } from 'rxjs';
import type { ColumnLayout } from './data-table-layout-store';
import { LocalStorageDataTableLayoutStore } from './local-storage-data-table-layout-store';

const KEY = 'au-data-table-state:iam.tag.list';

const LAYOUT: ColumnLayout = {
  columnPinning: { left: ['a'], right: [] },
  columnVisibility: { b: false },
  columnOrder: ['a', 'b'],
};

describe('LocalStorageDataTableLayoutStore', () => {
  const store = new LocalStorageDataTableLayoutStore();

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('saves under au-data-table-state:<tableId>', () => {
    store.save('iam.tag.list', LAYOUT);

    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual(LAYOUT);
  });

  it('loads what an earlier version stored under the same key', async () => {
    localStorage.setItem(KEY, JSON.stringify(LAYOUT));

    expect(await firstValueFrom(store.load('iam.tag.list'))).toEqual(LAYOUT);
  });

  it('loads null when nothing is stored', async () => {
    expect(await firstValueFrom(store.load('iam.tag.list'))).toBeNull();
  });

  it('loads null for a malformed or incomplete entry', async () => {
    localStorage.setItem(KEY, '{not json');
    expect(await firstValueFrom(store.load('iam.tag.list'))).toBeNull();

    localStorage.setItem(KEY, JSON.stringify({ columnVisibility: {} }));
    expect(await firstValueFrom(store.load('iam.tag.list'))).toBeNull();
  });

  it('clears only the entry of the tableId', () => {
    localStorage.setItem(KEY, JSON.stringify(LAYOUT));
    localStorage.setItem('au-data-table-state:iam.role.list', JSON.stringify(LAYOUT));

    store.clear('iam.tag.list');

    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem('au-data-table-state:iam.role.list')).not.toBeNull();
  });

  it('degrades to "no layout" when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(await firstValueFrom(store.load('iam.tag.list'))).toBeNull();
    expect(() => store.save('iam.tag.list', LAYOUT)).not.toThrow();
    expect(() => store.clear('iam.tag.list')).not.toThrow();
  });
});
