import { TestBed } from '@angular/core/testing';
import { convertToParamMap, type ActivatedRouteSnapshot } from '@angular/router';
import { DataTableViewsStore } from '../services/data-table-views-store';
import { writeWorkingStateCopy } from '../services/working-state-storage';
import { buildWorkingStateMetadata, type WorkingStateColumn } from './parse-working-state';
import {
  resolveListWorkingState,
  type ResolveListWorkingStateOptions,
} from './resolve-list-working-state';

const TABLE_ID = 'iam.tag.list';
const COPY_KEY = `au-data-table-working-state:${TABLE_ID}`;

const COLUMNS: WorkingStateColumn[] = [
  { id: 'name', sortable: true, filterable: true, filter: { type: 'text' } },
  {
    id: 'legalEntity.name',
    filterable: true,
    filter: { type: 'relation', field: 'legalEntityId' },
  },
];
const LEGAL_ENTITY_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const OPTIONS: ResolveListWorkingStateOptions = {
  tableId: TABLE_ID,
  metadata: buildWorkingStateMetadata(COLUMNS, {}),
};
const DEFERRING: ResolveListWorkingStateOptions = {
  tableId: TABLE_ID,
  metadata: buildWorkingStateMetadata(COLUMNS, { deferredColumnPrefixes: ['customField.'] }),
};

const DEFERRING_SEARCH: ResolveListWorkingStateOptions = {
  tableId: TABLE_ID,
  metadata: buildWorkingStateMetadata(COLUMNS, { deferSearch: true }),
};

/** Runs the resolver in an injection context with a views store of the given availability. */
function run(
  route: ActivatedRouteSnapshot,
  options: ResolveListWorkingStateOptions,
  storeAvailable = false,
) {
  TestBed.configureTestingModule({
    providers: [{ provide: DataTableViewsStore, useValue: { available: storeAvailable } }],
  });
  return TestBed.runInInjectionContext(() => resolveListWorkingState(route, options));
}

function snapshot(params: Record<string, string> = {}): ActivatedRouteSnapshot {
  return { queryParamMap: convertToParamMap(params) } as ActivatedRouteSnapshot;
}

function encodeRaw(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('resolveListWorkingState', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('parses the query params and ignores the stored copy when params are present', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = run(snapshot({ search: 'url', page: '2' }), OPTIONS);

    expect(result.state).toEqual({ search: 'url', sort: null, page: 2, size: 10, filter: null });
    expect(result.skipFetch).toBe(false);
  });

  it('parses the stored copy when there are no working-state params', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored', sort: '-name' });

    const result = run(snapshot(), OPTIONS);

    expect(result.state.search).toBe('stored');
    expect(result.state.sort).toEqual({ id: 'name', desc: true });
  });

  it('gives the defaults when there are neither params nor a copy', () => {
    const result = run(snapshot(), OPTIONS);

    expect(result.state).toEqual({ search: '', sort: null, page: 0, size: 10, filter: null });
    expect(result.issues).toEqual([]);
    expect(result.filter).toBe('none');
    expect(result.skipFetch).toBe(false);
  });

  it('counts view alone as no working-state params and keeps it', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = run(snapshot({ view: 'saved' }), OPTIONS);

    expect(result.state.search).toBe('stored');
    expect(result.view).toBe('saved');
  });

  it('returns a stale copy through the same parser, reporting its issues', () => {
    writeWorkingStateCopy(TABLE_ID, { sort: 'removedColumn' });

    const result = run(snapshot(), OPTIONS);

    expect(result.state.sort).toBeNull();
    expect(result.issues).toEqual(['sort']);
  });

  it('signals no fetch for a deferred filter and returns the parsed scalars', () => {
    const filter = encodeRaw(
      JSON.stringify({ and: [{ c: 'customField.abc', o: 'contains', v: 'x' }] }),
    );

    const result = run(snapshot({ filter, page: '1' }), DEFERRING);

    expect(result.filter).toBe('deferred');
    expect(result.deferredFilterRaw).toBe(filter);
    expect(result.state.page).toBe(1);
    expect(result.skipFetch).toBe(true);
  });

  it('signals no fetch for a relation leaf and forwards the ids to look up', () => {
    const filter = encodeRaw(
      JSON.stringify({
        and: [{ c: 'legalEntity.name', o: 'in', v: [LEGAL_ENTITY_ID] }],
      }),
    );

    const result = run(snapshot({ filter, page: '1' }), OPTIONS);

    expect(result.filter).toBe('deferred');
    expect(result.skipFetch).toBe(true);
    expect(result.state.filter).toBeNull();
    expect(result.state.page).toBe(1);
    expect(result.pendingRelationIds).toEqual(new Map([['legalEntity.name', [LEGAL_ENTITY_ID]]]));
  });

  it('keeps the fetch and reports no pending ids for a filter without a relation leaf', () => {
    const filter = encodeRaw(JSON.stringify({ and: [{ c: 'name', o: 'contains', v: 'x' }] }));

    const result = run(snapshot({ filter }), OPTIONS);

    expect(result.filter).toBe('valid');
    expect(result.skipFetch).toBe(false);
    expect(result.pendingRelationIds).toBeUndefined();
  });

  it('signals no fetch for a non-empty search when the table defers its search', () => {
    const result = run(snapshot({ search: 'acme', page: '1' }), DEFERRING_SEARCH);

    expect(result.skipFetch).toBe(true);
    expect(result.filter).toBe('none');
    expect(result.state.search).toBe('acme');
    expect(result.state.page).toBe(1);
  });

  it('defers a search restored from the stored copy', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = run(snapshot(), DEFERRING_SEARCH);

    expect(result.state.search).toBe('stored');
    expect(result.skipFetch).toBe(true);
  });

  it('keeps the fetch for an empty search even when the table defers its search', () => {
    const result = run(snapshot({ page: '2' }), DEFERRING_SEARCH);

    expect(result.skipFetch).toBe(false);
  });

  it('does not defer a search in a table that did not declare it', () => {
    expect(run(snapshot({ search: 'acme' }), OPTIONS).skipFetch).toBe(false);
  });

  it('returns issues for an invalid param and shows no UI', () => {
    const result = run(snapshot({ filter: '!!!', size: '7' }), OPTIONS);

    expect(result.issues.sort()).toEqual(['filter', 'size']);
    expect(result.skipFetch).toBe(false);
    expect(localStorage.getItem(COPY_KEY)).toBeNull();
  });

  describe('with a views store', () => {
    it('awaits the active view when there are no params and no copy', () => {
      const result = run(snapshot(), OPTIONS, true);

      expect(result.awaitsActiveView).toBe(true);
      expect(result.skipFetch).toBe(true);
      expect(result.state).toEqual({ search: '', sort: null, page: 0, size: 10, filter: null });
    });

    it('does not await when the store is unavailable', () => {
      const result = run(snapshot(), OPTIONS, false);

      expect(result.awaitsActiveView).toBe(false);
      expect(result.skipFetch).toBe(false);
    });

    it.each([
      ['a search', { search: 'acme' }],
      ['a sort', { sort: 'name' }],
      ['a page', { page: '1' }],
      ['a size', { size: '20' }],
    ])('parses %s as today and does not await', (_label, params) => {
      const result = run(snapshot(params), OPTIONS, true);

      expect(result.awaitsActiveView).toBe(false);
      expect(result.skipFetch).toBe(false);
    });

    it('does not await when a session copy exists and parses it', () => {
      writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

      const result = run(snapshot(), OPTIONS, true);

      expect(result.awaitsActiveView).toBe(false);
      expect(result.state.search).toBe('stored');
    });

    it('counts view alone as a URL param: no copy, no await, defaults, view kept', () => {
      writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

      const result = run(snapshot({ view: 'saved' }), OPTIONS, true);

      expect(result.awaitsActiveView).toBe(false);
      expect(result.skipFetch).toBe(false);
      expect(result.state.search).toBe('');
      expect(result.view).toBe('saved');
    });

    it('does not await when an empty copy was stored (the user cleared the state)', () => {
      writeWorkingStateCopy(TABLE_ID, {});

      expect(run(snapshot(), OPTIONS, true).awaitsActiveView).toBe(false);
    });
  });
});
