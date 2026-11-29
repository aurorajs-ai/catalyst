import '@angular/compiler';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, type ParamMap } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { BehaviorSubject } from 'rxjs';
import { encodeFilterTree } from '../../components/data-table/lib/filter-tree-codec';
import {
  buildWorkingStateMetadata,
  parseWorkingState,
  type WorkingStateMetadata,
} from '../../components/data-table/lib/parse-working-state';
import { writeWorkingStateCopy } from '../../components/data-table/services/working-state-storage';
import type { FilterTree, TableWorkingState } from '../../components/data-table/types';
import { useUrlWorkingState, type UrlWorkingStateConfig } from './use-url-working-state';

vi.mock('@spartan-ng/brain/sonner', () => ({ toast: { warning: vi.fn() } }));

const TABLE_ID = 'iam.tag.list';
const COPY_KEY = `au-data-table-working-state:${TABLE_ID}`;

const DEFAULT_STATE: TableWorkingState = {
  search: '',
  sort: null,
  page: 0,
  size: 10,
  filter: null,
};

const COLUMNS = [
  { id: 'name', sortable: true, filterable: true },
  { id: 'createdAt', sortable: true, filterable: true },
];

const METADATA = buildWorkingStateMetadata(COLUMNS, {});
const DEFERRING_METADATA = buildWorkingStateMetadata(COLUMNS, {
  deferredColumnPrefixes: ['customField.'],
});

const DEFERRING_SEARCH_METADATA = buildWorkingStateMetadata(COLUMNS, { deferSearch: true });

function encodeRaw(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

interface SetupOptions {
  url?: Record<string, string>;
  state?: TableWorkingState;
  resolved?: ReturnType<typeof parseWorkingState>;
  enabled?: boolean;
  metadata?: WorkingStateMetadata;
  deferredMetadata?: () => WorkingStateMetadata | undefined;
}

function setup(options: SetupOptions = {}) {
  const queryParamMap$ = new BehaviorSubject<ParamMap>(convertToParamMap(options.url ?? {}));
  const route = {
    get snapshot() {
      return { queryParamMap: queryParamMap$.value };
    },
    queryParamMap: queryParamMap$.asObservable(),
  };
  const router = { navigate: vi.fn(() => Promise.resolve(true)) };
  const workingState: WritableSignal<TableWorkingState> = signal(options.state ?? DEFAULT_STATE);
  const paginated = {
    workingState: workingState.asReadonly(),
    hydrate: vi.fn((next: TableWorkingState) => workingState.set(next)),
    refetch: vi.fn(() => Promise.resolve()),
  };
  const enabled = signal(options.enabled ?? true);

  TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: router },
      { provide: ActivatedRoute, useValue: route },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
    ],
  });

  const config: UrlWorkingStateConfig = {
    tableId: TABLE_ID,
    paginated,
    metadata: options.metadata ?? METADATA,
    resolved: options.resolved,
    enabled: () => enabled(),
    deferredMetadata: options.deferredMetadata,
  };
  const binding = TestBed.runInInjectionContext(() => useUrlWorkingState(config));
  TestBed.tick();

  return { binding, route, router, queryParamMap$, paginated, workingState, enabled };
}

function navigatedParams(router: { navigate: ReturnType<typeof vi.fn> }, call = 0): unknown {
  return (router.navigate.mock.calls[call] as unknown[])[1];
}

function copy(): unknown {
  const raw = localStorage.getItem(COPY_KEY);
  return raw === null ? null : JSON.parse(raw);
}

describe('useUrlWorkingState', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(toast.warning).mockClear();
  });

  describe('writing the URL', () => {
    it('replaces the URL, merges, relative to the route, with null for default params', () => {
      const { router, route } = setup({
        state: { ...DEFAULT_STATE, search: 'acme', page: 2, size: 20 },
      });

      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: route,
        queryParams: { search: 'acme', sort: null, page: '2', size: '20', filter: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });

    it('writes a state change made after the first run', () => {
      const { router, workingState } = setup();
      expect(router.navigate).not.toHaveBeenCalled();

      workingState.set({ ...DEFAULT_STATE, sort: { id: 'createdAt', desc: true } });
      TestBed.tick();

      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(navigatedParams(router)).toMatchObject({
        queryParams: { sort: '-createdAt', search: null, page: null, size: null, filter: null },
      });
    });

    it('does not navigate when the serialized params equal the current ones', () => {
      const { router } = setup({
        url: { search: 'acme', sort: '-createdAt' },
        state: { ...DEFAULT_STATE, search: 'acme', sort: { id: 'createdAt', desc: true } },
      });

      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('never navigates for a URL that only carries view and foreign params', () => {
      const { router } = setup({ url: { view: 'saved', other: 'x' } });

      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('writes only the owned keys, so merge keeps view and foreign params', () => {
      const { router } = setup({
        url: { view: 'saved' },
        state: { ...DEFAULT_STATE, search: 'a' },
      });

      const written = navigatedParams(router) as { queryParams: object };
      expect(Object.keys(written.queryParams).sort()).toEqual([
        'filter',
        'page',
        'search',
        'size',
        'sort',
      ]);
    });
  });

  describe('the localStorage copy', () => {
    it('copies the serialized state on the first run and on every change', () => {
      const { workingState } = setup({ state: { ...DEFAULT_STATE, search: 'acme' } });
      expect(copy()).toEqual({ search: 'acme' });

      workingState.set({ ...DEFAULT_STATE, search: 'beta', page: 1 });
      TestBed.tick();

      expect(copy()).toEqual({ search: 'beta', page: '1' });
    });

    it('restores a copy parsed by the resolver into the URL on the first run', () => {
      writeWorkingStateCopy(TABLE_ID, { search: 'acme', sort: '-name' });
      const resolved = parseWorkingState({ search: 'acme', sort: '-name' }, METADATA);

      const { router } = setup({ resolved, state: resolved.state });

      expect(navigatedParams(router)).toMatchObject({
        queryParams: { search: 'acme', sort: '-name', page: null, size: null, filter: null },
      });
    });

    it('lets explicit params win over the stored copy and updates the copy', () => {
      writeWorkingStateCopy(TABLE_ID, { search: 'acme' });
      const resolved = parseWorkingState({ search: 'beta' }, METADATA);

      const { router } = setup({
        url: { search: 'beta' },
        resolved,
        state: resolved.state,
      });

      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toEqual({ search: 'beta' });
    });
  });

  describe('deep link entry', () => {
    it('triggers no fetch on entry: the resolver seed is the only one', () => {
      const url = { page: '2', size: '20', sort: '-name' };
      const resolved = parseWorkingState(url, METADATA);
      const { paginated, router, queryParamMap$ } = setup({
        url,
        resolved,
        state: resolved.state,
      });

      // The router echoes the URL it already has.
      queryParamMap$.next(convertToParamMap(url));
      TestBed.tick();

      expect(resolved.state).toMatchObject({ page: 2, size: 20, sort: { id: 'name', desc: true } });
      expect(paginated.refetch).not.toHaveBeenCalled();
      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('embedded lists (enabled false)', () => {
    it('neither reads nor writes the URL nor the copy', () => {
      const { router, paginated, queryParamMap$, workingState } = setup({
        enabled: false,
        state: { ...DEFAULT_STATE, search: 'acme' },
      });

      workingState.set({ ...DEFAULT_STATE, search: 'beta' });
      queryParamMap$.next(convertToParamMap({ search: 'zeta' }));
      TestBed.tick();

      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toBeNull();
      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(paginated.refetch).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
    });
    it('never touches the route when disabled, even if its param map is unavailable', () => {
      const touched = vi.fn();
      const route = {
        get snapshot() {
          touched('snapshot');
          return {};
        },
        get queryParamMap(): never {
          touched('queryParamMap');
          throw new Error('queryParamMap read while disabled');
        },
      };
      const router = { navigate: vi.fn(() => Promise.resolve(true)) };
      const workingState = signal<TableWorkingState>({ ...DEFAULT_STATE, search: 'acme' });
      TestBed.configureTestingModule({
        providers: [
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: route },
          { provide: TranslocoService, useValue: { translate: (key: string) => key } },
        ],
      });

      TestBed.runInInjectionContext(() =>
        useUrlWorkingState({
          tableId: TABLE_ID,
          paginated: {
            workingState: workingState.asReadonly(),
            hydrate: vi.fn(),
            refetch: vi.fn(() => Promise.resolve()),
          },
          metadata: METADATA,
          enabled: () => false,
        }),
      );
      workingState.set({ ...DEFAULT_STATE, search: 'beta' });
      TestBed.tick();

      expect(touched).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toBeNull();
    });
  });

  describe('notices', () => {
    const orTree = {
      or: [
        { c: 'name', o: 'contains', v: 'x' },
        { c: 'secret', o: 'contains', v: 'y' },
      ],
    };

    it('discards an invalid filter with exactly one toast and rewrites the URL without it', () => {
      const filter = encodeRaw(JSON.stringify(orTree));
      const resolved = parseWorkingState({ filter, search: 'acme' }, METADATA);

      const { router } = setup({
        url: { filter, search: 'acme' },
        resolved,
        state: resolved.state,
      });

      expect(toast.warning).toHaveBeenCalledTimes(1);
      expect(toast.warning).toHaveBeenCalledWith('InvalidFilterDiscarded');
      expect(navigatedParams(router)).toMatchObject({
        queryParams: { filter: null, search: 'acme' },
      });
    });

    it('shows InvalidTableParamsDropped for a dropped scalar and rewrites the URL', () => {
      const resolved = parseWorkingState({ page: '-1', sort: 'name' }, METADATA);

      const { router } = setup({
        url: { page: '-1', sort: 'name' },
        resolved,
        state: resolved.state,
      });

      expect(toast.warning).toHaveBeenCalledTimes(1);
      expect(toast.warning).toHaveBeenCalledWith('InvalidTableParamsDropped');
      expect(navigatedParams(router)).toMatchObject({
        queryParams: { page: null, sort: 'name' },
      });
    });

    it('shows one toast carrying both notices when a filter and a scalar are dropped', () => {
      const filter = encodeRaw(JSON.stringify(orTree));
      const resolved = parseWorkingState({ filter, size: '7' }, METADATA);

      setup({ url: { filter, size: '7' }, resolved, state: resolved.state });

      expect(toast.warning).toHaveBeenCalledTimes(1);
      const message = vi.mocked(toast.warning).mock.calls[0][0] as string;
      expect(message).toContain('InvalidFilterDiscarded');
      expect(message).toContain('InvalidTableParamsDropped');
    });

    it('shows no notice for a clean entry or for the reserved view param', () => {
      const resolved = parseWorkingState({ view: 'anything', search: 'a' }, METADATA);

      setup({ url: { view: 'anything', search: 'a' }, resolved, state: resolved.state });

      expect(toast.warning).not.toHaveBeenCalled();
    });
  });

  describe('external query param changes', () => {
    it('applies a different external map through hydrate plus one refetch', () => {
      const { paginated, queryParamMap$, router } = setup();

      queryParamMap$.next(convertToParamMap({ search: 'zeta', page: '3' }));
      TestBed.tick();

      expect(paginated.hydrate).toHaveBeenCalledTimes(1);
      expect(paginated.hydrate).toHaveBeenCalledWith({ ...DEFAULT_STATE, search: 'zeta', page: 3 });
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('does not re-apply the binding own write when the router echoes it', () => {
      const { paginated, queryParamMap$, workingState } = setup();

      workingState.set({ ...DEFAULT_STATE, search: 'mine' });
      TestBed.tick();
      queryParamMap$.next(convertToParamMap({ search: 'mine' }));
      TestBed.tick();

      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('writes the current state back when the external map has no working-state params', () => {
      const { router, queryParamMap$ } = setup({
        url: { search: 'acme' },
        state: { ...DEFAULT_STATE, search: 'acme' },
      });

      queryParamMap$.next(convertToParamMap({}));
      TestBed.tick();

      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(navigatedParams(router)).toMatchObject({ queryParams: { search: 'acme' } });
    });

    it('shows the notice and drops the bad param of an external map', () => {
      const { paginated, queryParamMap$, router } = setup();

      queryParamMap$.next(convertToParamMap({ size: '7', search: 'ok' }));
      TestBed.tick();

      expect(toast.warning).toHaveBeenCalledWith('InvalidTableParamsDropped');
      expect(paginated.hydrate).toHaveBeenCalledWith({ ...DEFAULT_STATE, search: 'ok' });
      expect(navigatedParams(router)).toMatchObject({ queryParams: { size: null, search: 'ok' } });
    });

    it('ignores a view-only change', () => {
      const { paginated, queryParamMap$ } = setup();

      queryParamMap$.next(convertToParamMap({ view: 'saved' }));
      TestBed.tick();

      expect(paginated.hydrate).not.toHaveBeenCalled();
    });
  });

  describe('deferred custom-field filter', () => {
    const tree: FilterTree = { and: [{ c: 'customField.abc', o: 'contains', v: 'x' }] };
    const filter = encodeFilterTree(tree);

    function deferredSetup(deferredMetadata: WritableSignal<WorkingStateMetadata | undefined>) {
      const resolved = parseWorkingState({ filter, search: 'q' }, DEFERRING_METADATA);
      expect(resolved.filter).toBe('deferred');
      return setup({
        url: { filter, search: 'q' },
        resolved,
        state: resolved.state,
        metadata: DEFERRING_METADATA,
        deferredMetadata: () => deferredMetadata(),
      });
    }

    it('stays pending, and writes neither the URL nor the copy, until the catalog resolves', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, router, paginated } = deferredSetup(metadata);

      expect(binding.pending()).toBe(true);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toBeNull();
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('hydrates a valid filter and fetches once when the catalog resolves', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated, router } = deferredSetup(metadata);

      metadata.set(
        buildWorkingStateMetadata([...COLUMNS, { id: 'customField.abc', filterable: true }], {}),
      );
      TestBed.tick();

      expect(binding.pending()).toBe(false);
      expect(paginated.hydrate).toHaveBeenCalledTimes(1);
      expect(paginated.hydrate).toHaveBeenCalledWith({
        ...DEFAULT_STATE,
        search: 'q',
        filter: tree,
      });
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(toast.warning).not.toHaveBeenCalled();
      // The URL already carries the filter, so nothing needs rewriting.
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toEqual({ search: 'q', filter });
    });

    it('discards the filter with the notice and fetches once when the column does not exist', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated, router } = deferredSetup(metadata);

      // A failed catalog resolves as "no definitions": no custom-field column exists.
      metadata.set(METADATA);
      TestBed.tick();

      expect(binding.pending()).toBe(false);
      expect(toast.warning).toHaveBeenCalledTimes(1);
      expect(toast.warning).toHaveBeenCalledWith('InvalidFilterDiscarded');
      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(navigatedParams(router)).toMatchObject({ queryParams: { filter: null, search: 'q' } });
    });
  });
  describe('deferred search (custom-field module)', () => {
    function searchSetup(
      deferredMetadata: WritableSignal<WorkingStateMetadata | undefined>,
      search = 'acme',
    ) {
      const resolved = parseWorkingState({ search }, DEFERRING_SEARCH_METADATA);
      return setup({
        url: { search },
        resolved,
        state: resolved.state,
        metadata: DEFERRING_SEARCH_METADATA,
        deferredMetadata: () => deferredMetadata(),
      });
    }

    it('stays pending, and writes neither the URL nor the copy, until the definitions arrive', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, router, paginated } = searchSetup(metadata);

      expect(binding.pending()).toBe(true);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toBeNull();
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('fetches exactly once when the definitions arrive, with no filter to hydrate', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated, router } = searchSetup(metadata);

      metadata.set(METADATA);
      TestBed.tick();

      expect(binding.pending()).toBe(false);
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
      // The URL already carries the search.
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toEqual({ search: 'acme' });
    });

    it('is not pending and does not refetch for an empty search', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated } = searchSetup(metadata, '');

      metadata.set(METADATA);
      TestBed.tick();

      expect(binding.pending()).toBe(false);
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('waits for the definitions on an external change with a search, then fetches once', () => {
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated, queryParamMap$ } = searchSetup(metadata, '');

      queryParamMap$.next(convertToParamMap({ search: 'zeta' }));
      TestBed.tick();

      expect(binding.pending()).toBe(true);
      expect(paginated.hydrate).toHaveBeenCalledWith({ ...DEFAULT_STATE, search: 'zeta' });
      expect(paginated.refetch).not.toHaveBeenCalled();

      metadata.set(METADATA);
      TestBed.tick();

      expect(binding.pending()).toBe(false);
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
    });
  });
});
