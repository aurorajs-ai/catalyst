import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, throwError } from 'rxjs';
import { TableViewToolsStore } from './table-view-tools-store';
import {
  createOwnTableViewMutation,
  deleteOwnTableViewMutation,
  getVisibleTableViewQuery,
  setActiveTableViewMutation,
  updateOwnTableViewMutation,
} from './table-view.graphql';

const TABLE_ID = 'iam.tag.list';
const STATE = {
  filter: 'abc',
  sort: '-name',
  columns: { columnPinning: {}, columnVisibility: {}, columnOrder: ['a'] },
};

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'v1',
    rowId: 1,
    tableId: TABLE_ID,
    name: 'Open',
    ownerAccountId: 'account-1',
    isShared: false,
    tenantId: null,
    isDefault: false,
    activeViewId: null,
    state: STATE,
    ...overrides,
  };
}

function setup(rows: unknown[] = []) {
  const apollo = {
    query: vi.fn(() => of({ data: { toolsGetVisibleTableView: rows } })),
    mutate: vi.fn((options: { mutation: unknown }) => {
      if (options.mutation === createOwnTableViewMutation) {
        return of({ data: { toolsCreateOwnTableView: row({ id: 'created' }) } });
      }
      if (options.mutation === updateOwnTableViewMutation) {
        return of({ data: { toolsUpdateOwnTableView: row({ name: 'Renamed' }) } });
      }
      return of({ data: {} });
    }),
  };
  TestBed.configureTestingModule({
    providers: [TableViewToolsStore, { provide: Apollo, useValue: apollo }],
  });
  return { apollo, store: TestBed.inject(TableViewToolsStore) };
}

describe('TableViewToolsStore', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is available: the `tools` package is installed', () => {
    expect(setup().store.available).toBe(true);
  });

  describe('list', () => {
    it('maps get-visible to views without the default row and reads the pointer from it', async () => {
      const shared = row({
        id: 'v2',
        name: 'Team',
        isShared: true,
        tenantId: 't1',
        ownerAccountId: 'other',
      });
      const { apollo, store } = setup([
        row(),
        shared,
        row({ id: 'default', isDefault: true, name: 'default', activeViewId: 'v2', state: {} }),
      ]);

      const snapshot = await firstValueFrom(store.list(TABLE_ID));

      expect(snapshot).toEqual({
        activeViewId: 'v2',
        views: [
          {
            id: 'v1',
            name: 'Open',
            isShared: false,
            tenantId: null,
            ownerAccountId: 'account-1',
            state: STATE,
          },
          {
            id: 'v2',
            name: 'Team',
            isShared: true,
            tenantId: 't1',
            ownerAccountId: 'other',
            state: STATE,
          },
        ],
      });
      expect(apollo.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: getVisibleTableViewQuery,
          variables: { tableId: TABLE_ID },
          fetchPolicy: 'network-only',
        }),
      );
    });

    it('answers no active view when the default row has no pointer or there is no default row', async () => {
      const withPointerless = setup([row(), row({ id: 'd', isDefault: true, activeViewId: null })]);
      expect((await firstValueFrom(withPointerless.store.list(TABLE_ID))).activeViewId).toBeNull();
      TestBed.resetTestingModule();

      const withoutDefault = setup([row()]);
      const snapshot = await firstValueFrom(withoutDefault.store.list(TABLE_ID));
      expect(snapshot.activeViewId).toBeNull();
      expect(snapshot.views).toHaveLength(1);
    });

    it('does not take the pointer from a non-default row', async () => {
      const { store } = setup([row({ activeViewId: 'v1' })]);

      expect((await firstValueFrom(store.list(TABLE_ID))).activeViewId).toBeNull();
    });
  });

  describe('create', () => {
    it('calls the owner mutation and answers the saved view', async () => {
      const { apollo, store } = setup();

      const created = await firstValueFrom(
        store.create(TABLE_ID, { name: 'Open', isShared: true, tenantId: 't1', state: STATE }),
      );

      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: createOwnTableViewMutation,
          variables: {
            payload: {
              tableId: TABLE_ID,
              name: 'Open',
              isShared: true,
              tenantId: 't1',
              state: STATE,
            },
          },
        }),
      );
      expect(created).toEqual(
        expect.objectContaining({ id: 'created', name: 'Open', state: STATE }),
      );
    });
  });

  describe('update', () => {
    it('calls the owner mutation with the share fields it was given', async () => {
      const { apollo, store } = setup();

      const updated = await firstValueFrom(
        store.update({ id: 'v1', name: 'Renamed', isShared: true, tenantId: 't1', state: STATE }),
      );

      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: updateOwnTableViewMutation,
          variables: {
            payload: { id: 'v1', name: 'Renamed', isShared: true, tenantId: 't1', state: STATE },
          },
        }),
      );
      expect(updated.name).toBe('Renamed');
    });

    it('sends no share field when it was given none', async () => {
      const { apollo, store } = setup();

      await firstValueFrom(store.update({ id: 'v1', name: 'Renamed', state: STATE }));

      const options = apollo.mutate.mock.calls[0][0] as unknown as {
        variables: { payload: object };
      };
      expect(Object.keys(options.variables.payload).sort()).toEqual(['id', 'name', 'state']);
    });
  });

  describe('delete', () => {
    it('calls the owner mutation with the id and completes', async () => {
      const { apollo, store } = setup();

      await expect(
        firstValueFrom(store.delete('v1'), { defaultValue: 'done' }),
      ).resolves.toBeUndefined();

      expect(apollo.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ mutation: deleteOwnTableViewMutation, variables: { id: 'v1' } }),
      );
    });
  });

  describe('setActive', () => {
    it('calls toolsSetActiveTableView with the table and the view', () => {
      const { apollo, store } = setup();

      store.setActive(TABLE_ID, 'v1');
      store.setActive(TABLE_ID, null);

      expect(apollo.mutate).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          mutation: setActiveTableViewMutation,
          variables: { payload: { tableId: TABLE_ID, viewId: 'v1' } },
        }),
      );
      expect(apollo.mutate).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          variables: { payload: { tableId: TABLE_ID, viewId: null } },
        }),
      );
    });

    it('logs a failure and never throws', () => {
      const { apollo, store } = setup();
      apollo.mutate.mockReturnValue(throwError(() => new Error('boom')));
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      expect(() => store.setActive(TABLE_ID, 'v1')).not.toThrow();

      expect(log).toHaveBeenCalledWith('Could not record the active view', expect.any(Error));
    });
  });
});
