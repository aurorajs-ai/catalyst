import { TestBed } from '@angular/core/testing';
import type { ColumnLayout } from '@aurora/components/data-table/services/data-table-layout-store';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, throwError } from 'rxjs';
import { TableViewLayoutToolsStore } from './table-view-layout-tools-store';
import {
  deleteOwnTableViewMutation,
  getVisibleTableViewQuery,
  saveDefaultColumnsTableViewMutation,
} from './table-view.graphql';

const TABLE_ID = 'iam.tag.list';

const LAYOUT_A: ColumnLayout = {
  columnPinning: { left: [], right: [] },
  columnVisibility: { a: false },
  columnOrder: ['a', 'b'],
};
const LAYOUT_B: ColumnLayout = {
  columnPinning: { left: ['b'], right: [] },
  columnVisibility: {},
  columnOrder: ['b', 'a'],
};

const personalView = { id: 'v1', isDefault: false, state: { columns: LAYOUT_A } };
const defaultView = { id: 'v2', isDefault: true, state: { columns: LAYOUT_B } };

function setup(rows: unknown[] = [personalView, defaultView]) {
  const apollo = {
    query: vi.fn(() => of({ data: { toolsGetVisibleTableView: rows } })),
    mutate: vi.fn(() => of({ data: {} })),
  };
  TestBed.configureTestingModule({
    providers: [TableViewLayoutToolsStore, { provide: Apollo, useValue: apollo }],
  });
  return { apollo, store: TestBed.inject(TableViewLayoutToolsStore) };
}

describe('TableViewLayoutToolsStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('load', () => {
    it('picks the isDefault row of get-visible, never a personal or shared view', async () => {
      const { apollo, store } = setup();

      expect(await firstValueFrom(store.load(TABLE_ID))).toEqual(LAYOUT_B);
      expect(apollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: getVisibleTableViewQuery,
          variables: { tableId: TABLE_ID },
          fetchPolicy: 'network-only',
        }),
      );
    });

    it('answers null when no row is the default one', async () => {
      const { store } = setup([personalView]);

      expect(await firstValueFrom(store.load(TABLE_ID))).toBeNull();
    });

    it('answers null when the default row has no column layout', async () => {
      const { store } = setup([{ id: 'v2', isDefault: true, state: {} }]);

      expect(await firstValueFrom(store.load(TABLE_ID))).toBeNull();
    });

    it('answers null when the request fails', async () => {
      const { apollo, store } = setup();
      apollo.query.mockReturnValue(throwError(() => new Error('403')));

      expect(await firstValueFrom(store.load(TABLE_ID))).toBeNull();
    });
  });

  describe('save', () => {
    it('sends one save-default-columns with the last layout of a burst', () => {
      const { apollo, store } = setup();

      store.save(TABLE_ID, LAYOUT_A);
      vi.advanceTimersByTime(300);
      store.save(TABLE_ID, LAYOUT_B);
      vi.advanceTimersByTime(499);
      expect(apollo.mutate).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: saveDefaultColumnsTableViewMutation,
          variables: { payload: { tableId: TABLE_ID, columns: LAYOUT_B } },
        }),
      );
    });

    it('debounces each tableId on its own', () => {
      const { apollo, store } = setup();

      store.save(TABLE_ID, LAYOUT_A);
      store.save('iam.role.list', LAYOUT_B);
      vi.advanceTimersByTime(500);

      expect(apollo.mutate).toHaveBeenCalledTimes(2);
    });

    it('does not throw when the save fails, logs it and keeps working', () => {
      const { apollo, store } = setup();
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      apollo.mutate.mockReturnValueOnce(throwError(() => new Error('500')));

      store.save(TABLE_ID, LAYOUT_A);
      expect(() => vi.advanceTimersByTime(500)).not.toThrow();
      expect(log).toHaveBeenCalledTimes(1);

      store.save(TABLE_ID, LAYOUT_B);
      vi.advanceTimersByTime(500);
      expect(apollo.mutate).toHaveBeenCalledTimes(2);
    });
  });

  describe('clear', () => {
    it('sends save-default-columns with empty columns and never deletes the default view', () => {
      const { apollo, store } = setup();

      store.clear(TABLE_ID);

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: saveDefaultColumnsTableViewMutation,
          variables: { payload: { tableId: TABLE_ID, columns: {} } },
        }),
      );
      expect(apollo.mutate).not.toHaveBeenCalledWith(
        expect.objectContaining({ mutation: deleteOwnTableViewMutation }),
      );
    });

    it('resets without reading the default view: the row also holds the active-view pointer', () => {
      const { apollo, store } = setup([personalView]);

      store.clear(TABLE_ID);

      expect(apollo.query).not.toHaveBeenCalled();
      expect(apollo.mutate).toHaveBeenCalledTimes(1);
    });

    it('cancels a pending save of the same tableId and sends only the reset', () => {
      const { apollo, store } = setup();

      store.save(TABLE_ID, LAYOUT_A);
      store.clear(TABLE_ID);
      vi.advanceTimersByTime(500);

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { payload: { tableId: TABLE_ID, columns: {} } },
        }),
      );
    });

    it('does not throw when the reset fails', () => {
      const { apollo, store } = setup();
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      apollo.mutate.mockReturnValue(throwError(() => new Error('500')));

      expect(() => store.clear(TABLE_ID)).not.toThrow();
      expect(log).toHaveBeenCalledTimes(1);
    });
  });
});
