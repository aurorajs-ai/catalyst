import { convertToParamMap, type ActivatedRouteSnapshot } from '@angular/router';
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
  beforeEach(() => localStorage.clear());

  it('parses the query params and ignores the stored copy when params are present', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = resolveListWorkingState(snapshot({ search: 'url', page: '2' }), OPTIONS);

    expect(result.state).toEqual({ search: 'url', sort: null, page: 2, size: 10, filter: null });
    expect(result.skipFetch).toBe(false);
  });

  it('parses the stored copy when there are no working-state params', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored', sort: '-name' });

    const result = resolveListWorkingState(snapshot(), OPTIONS);

    expect(result.state.search).toBe('stored');
    expect(result.state.sort).toEqual({ id: 'name', desc: true });
  });

  it('gives the defaults when there are neither params nor a copy', () => {
    const result = resolveListWorkingState(snapshot(), OPTIONS);

    expect(result.state).toEqual({ search: '', sort: null, page: 0, size: 10, filter: null });
    expect(result.issues).toEqual([]);
    expect(result.filter).toBe('none');
    expect(result.skipFetch).toBe(false);
  });

  it('counts view alone as no working-state params and keeps it', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = resolveListWorkingState(snapshot({ view: 'saved' }), OPTIONS);

    expect(result.state.search).toBe('stored');
    expect(result.view).toBe('saved');
  });

  it('returns a stale copy through the same parser, reporting its issues', () => {
    writeWorkingStateCopy(TABLE_ID, { sort: 'removedColumn' });

    const result = resolveListWorkingState(snapshot(), OPTIONS);

    expect(result.state.sort).toBeNull();
    expect(result.issues).toEqual(['sort']);
  });

  it('signals no fetch for a deferred filter and returns the parsed scalars', () => {
    const filter = encodeRaw(
      JSON.stringify({ and: [{ c: 'customField.abc', o: 'contains', v: 'x' }] }),
    );

    const result = resolveListWorkingState(snapshot({ filter, page: '1' }), DEFERRING);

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

    const result = resolveListWorkingState(snapshot({ filter, page: '1' }), OPTIONS);

    expect(result.filter).toBe('deferred');
    expect(result.skipFetch).toBe(true);
    expect(result.state.filter).toBeNull();
    expect(result.state.page).toBe(1);
    expect(result.pendingRelationIds).toEqual(new Map([['legalEntity.name', [LEGAL_ENTITY_ID]]]));
  });

  it('keeps the fetch and reports no pending ids for a filter without a relation leaf', () => {
    const filter = encodeRaw(JSON.stringify({ and: [{ c: 'name', o: 'contains', v: 'x' }] }));

    const result = resolveListWorkingState(snapshot({ filter }), OPTIONS);

    expect(result.filter).toBe('valid');
    expect(result.skipFetch).toBe(false);
    expect(result.pendingRelationIds).toBeUndefined();
  });

  it('signals no fetch for a non-empty search when the table defers its search', () => {
    const result = resolveListWorkingState(
      snapshot({ search: 'acme', page: '1' }),
      DEFERRING_SEARCH,
    );

    expect(result.skipFetch).toBe(true);
    expect(result.filter).toBe('none');
    expect(result.state.search).toBe('acme');
    expect(result.state.page).toBe(1);
  });

  it('defers a search restored from the stored copy', () => {
    writeWorkingStateCopy(TABLE_ID, { search: 'stored' });

    const result = resolveListWorkingState(snapshot(), DEFERRING_SEARCH);

    expect(result.state.search).toBe('stored');
    expect(result.skipFetch).toBe(true);
  });

  it('keeps the fetch for an empty search even when the table defers its search', () => {
    const result = resolveListWorkingState(snapshot({ page: '2' }), DEFERRING_SEARCH);

    expect(result.skipFetch).toBe(false);
  });

  it('does not defer a search in a table that did not declare it', () => {
    expect(resolveListWorkingState(snapshot({ search: 'acme' }), OPTIONS).skipFetch).toBe(false);
  });

  it('returns issues for an invalid param and shows no UI', () => {
    const result = resolveListWorkingState(snapshot({ filter: '!!!', size: '7' }), OPTIONS);

    expect(result.issues.sort()).toEqual(['filter', 'size']);
    expect(result.skipFetch).toBe(false);
    expect(localStorage.getItem(COPY_KEY)).toBeNull();
  });
});
