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
  type WorkingStateColumn,
  type WorkingStateMetadata,
} from '../../components/data-table/lib/parse-working-state';
import { writeWorkingStateCopy } from '../../components/data-table/services/working-state-storage';
import type {
  FilterTree,
  RelationFilterSource,
  TableWorkingState,
} from '../../components/data-table/types';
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

const COLUMNS: WorkingStateColumn[] = [
  { id: 'name', sortable: true, filterable: true, filter: { type: 'text' } },
  { id: 'createdAt', sortable: true, filterable: true, filter: { type: 'text' } },
];

const CUSTOM_FIELD_COLUMN: WorkingStateColumn = {
  id: 'customField.abc',
  filterable: true,
  filter: { type: 'text' },
  customField: { definitionId: 'abc', type: 'text' },
};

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
  relationSources?: Readonly<Record<string, RelationFilterSource>>;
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
    relationSources: options.relationSources,
  };
  const binding = TestBed.runInInjectionContext(() => useUrlWorkingState(config));
  TestBed.tick();

  return { binding, route, router, queryParamMap$, paginated, workingState, enabled };
}

function navigatedParams(router: { navigate: ReturnType<typeof vi.fn> }, call = 0): unknown {
  return (router.navigate.mock.calls[call] as unknown[])[1];
}

function copy(): unknown {
  const raw = sessionStorage.getItem(COPY_KEY);
  return raw === null ? null : JSON.parse(raw);
}

describe('useUrlWorkingState', () => {
  beforeEach(() => {
    sessionStorage.clear();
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

  describe('the sessionStorage copy', () => {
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

      metadata.set(buildWorkingStateMetadata([...COLUMNS, CUSTOM_FIELD_COLUMN], {}));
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
  describe('deferred relation filter', () => {
    const idA = '11111111-1111-4111-8111-111111111111';
    const idB = '22222222-2222-4222-8222-222222222222';
    const tree: FilterTree = { and: [{ c: 'role.name', o: 'in', v: [idA, idB] }] };
    const filter = encodeFilterTree(tree);
    const REL_METADATA = buildWorkingStateMetadata(
      [
        ...COLUMNS,
        { id: 'role.name', filterable: true, filter: { type: 'relation', field: 'roleId' } },
      ],
      {},
    );

    function sourceFor(findByIds: RelationFilterSource['findByIds']): RelationFilterSource {
      return {
        options: signal([]),
        loading: signal(false),
        labels: signal(new Map()),
        onSearch: vi.fn(),
        onLoadMore: vi.fn(),
        loadFirstPage: vi.fn(),
        findByIds,
      };
    }

    function relationSetup(
      findByIds: RelationFilterSource['findByIds'],
      extra: Partial<SetupOptions> = {},
    ) {
      const resolved = parseWorkingState({ filter, search: 'q' }, REL_METADATA);
      expect(resolved.filter).toBe('deferred');
      expect(resolved.pendingRelationIds).toEqual(new Map([['role.name', [idA, idB]]]));
      return setup({
        url: { filter, search: 'q' },
        resolved,
        state: resolved.state,
        metadata: REL_METADATA,
        relationSources: { 'role.name': sourceFor(findByIds) },
        ...extra,
      });
    }

    async function flush(): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve, 0));
      TestBed.tick();
    }

    it('is pending and writes neither the URL nor the copy while the lookup runs', () => {
      const { binding, router, paginated } = relationSetup(() => new Promise(() => undefined));

      expect(binding.pending()).toBe(true);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(copy()).toBeNull();
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('hydrates the filter and fetches once when every id exists, with no notice', async () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set([idA, idB])));
      const { binding, paginated, router } = relationSetup(findByIds);

      await flush();

      expect(findByIds).toHaveBeenCalledTimes(1);
      expect(findByIds).toHaveBeenCalledWith([idA, idB]);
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

    it('discards the whole filter with one notice and fetches once when an id is missing', async () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set([idA])));
      const { binding, paginated, router } = relationSetup(findByIds);

      await flush();

      expect(binding.pending()).toBe(false);
      expect(toast.warning).toHaveBeenCalledTimes(1);
      expect(toast.warning).toHaveBeenCalledWith('InvalidFilterDiscarded');
      expect(paginated.hydrate).not.toHaveBeenCalled();
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(navigatedParams(router)).toMatchObject({ queryParams: { filter: null, search: 'q' } });
    });

    it('does no lookup when the filter has no relation leaf', () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set<string>()));
      const textFilter = encodeFilterTree({ and: [{ c: 'name', o: 'contains', v: 'x' }] });
      const resolved = parseWorkingState({ filter: textFilter }, REL_METADATA);
      expect(resolved.filter).toBe('valid');

      const { binding, paginated } = setup({
        url: { filter: textFilter },
        resolved,
        state: resolved.state,
        metadata: REL_METADATA,
        relationSources: { 'role.name': sourceFor(findByIds) },
      });

      expect(findByIds).not.toHaveBeenCalled();
      expect(binding.pending()).toBe(false);
      expect(paginated.refetch).not.toHaveBeenCalled();
    });

    it('does no lookup for a deferred custom-field filter', () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set<string>()));
      const customFilter = encodeFilterTree({
        and: [{ c: 'customField.abc', o: 'contains', v: 'x' }],
      });
      const metadata = signal<WorkingStateMetadata | undefined>(undefined);
      const resolved = parseWorkingState({ filter: customFilter }, DEFERRING_METADATA);

      setup({
        url: { filter: customFilter },
        resolved,
        state: resolved.state,
        metadata: DEFERRING_METADATA,
        deferredMetadata: () => metadata(),
        relationSources: { 'role.name': sourceFor(findByIds) },
      });
      metadata.set(buildWorkingStateMetadata([...COLUMNS, CUSTOM_FIELD_COLUMN], {}));
      TestBed.tick();

      expect(findByIds).not.toHaveBeenCalled();
    });

    it('waits for the late columns, then looks the relations up and parses with them', async () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set([idA, idB])));
      const late = signal<WorkingStateMetadata | undefined>(undefined);
      const { binding, paginated } = relationSetup(findByIds, {
        deferredMetadata: () => late(),
      });

      await flush();
      expect(findByIds).not.toHaveBeenCalled();
      expect(binding.pending()).toBe(true);

      late.set(REL_METADATA);
      await flush();

      expect(findByIds).toHaveBeenCalledTimes(1);
      expect(binding.pending()).toBe(false);
      expect(paginated.hydrate).toHaveBeenCalledWith({
        ...DEFAULT_STATE,
        search: 'q',
        filter: tree,
      });
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
    });

    it('discards a lookup overtaken by a newer external URL change', async () => {
      let resolveLookup: (found: ReadonlySet<string>) => void = () => undefined;
      const findByIds = vi.fn(
        () => new Promise<ReadonlySet<string>>((resolve) => (resolveLookup = resolve)),
      );
      const { binding, paginated, queryParamMap$ } = relationSetup(findByIds);

      queryParamMap$.next(convertToParamMap({ search: 'zeta' }));
      TestBed.tick();
      expect(paginated.hydrate).toHaveBeenCalledTimes(1);
      expect(paginated.hydrate).toHaveBeenCalledWith({ ...DEFAULT_STATE, search: 'zeta' });
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(binding.pending()).toBe(false);

      resolveLookup(new Set([idA, idB]));
      await flush();

      expect(paginated.hydrate).toHaveBeenCalledTimes(1);
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it('looks relations up for a relation filter that arrives with an external URL change', async () => {
      const findByIds = vi.fn(() => Promise.resolve(new Set([idA, idB])));
      const { binding, paginated, queryParamMap$ } = setup({
        metadata: REL_METADATA,
        relationSources: { 'role.name': sourceFor(findByIds) },
      });

      queryParamMap$.next(convertToParamMap({ filter }));
      TestBed.tick();
      expect(binding.pending()).toBe(true);
      expect(paginated.refetch).not.toHaveBeenCalled();

      await flush();

      expect(findByIds).toHaveBeenCalledWith([idA, idB]);
      expect(binding.pending()).toBe(false);
      expect(paginated.hydrate).toHaveBeenLastCalledWith({ ...DEFAULT_STATE, filter: tree });
      expect(paginated.refetch).toHaveBeenCalledTimes(1);
    });

    describe('an external change that keeps the same filter while the lookup is in flight', () => {
      function pendingLookups() {
        const resolvers: Array<(found: ReadonlySet<string>) => void> = [];
        const findByIds = vi.fn(
          () =>
            new Promise<ReadonlySet<string>>((resolve) => {
              resolvers.push(resolve);
            }),
        );
        return { findByIds, resolveAll: () => resolvers.forEach((r) => r(new Set([idA, idB]))) };
      }

      it('restarts the lookup on a page-only change and leaves the table not pending', async () => {
        const { findByIds, resolveAll } = pendingLookups();
        const { binding, paginated, queryParamMap$ } = relationSetup(findByIds);

        queryParamMap$.next(convertToParamMap({ filter, search: 'q', page: '2' }));
        TestBed.tick();
        resolveAll();
        await flush();

        expect(binding.pending()).toBe(false);
        expect(paginated.refetch).toHaveBeenCalledTimes(1);
        expect(paginated.hydrate).toHaveBeenLastCalledWith({
          ...DEFAULT_STATE,
          search: 'q',
          page: 2,
          filter: tree,
        });
        expect(toast.warning).not.toHaveBeenCalled();
      });

      it('keeps the in-flight lookup valid when the list is re-entered with no params', async () => {
        const { findByIds, resolveAll } = pendingLookups();
        const { binding, paginated, queryParamMap$ } = relationSetup(findByIds);

        queryParamMap$.next(convertToParamMap({}));
        TestBed.tick();
        resolveAll();
        await flush();

        expect(findByIds).toHaveBeenCalledTimes(1);
        expect(binding.pending()).toBe(false);
        expect(paginated.refetch).toHaveBeenCalledTimes(1);
        expect(paginated.hydrate).toHaveBeenLastCalledWith({
          ...DEFAULT_STATE,
          search: 'q',
          filter: tree,
        });
      });
    });

    it('throws when a pending relation leaf has no entry in relationSources', () => {
      const resolved = parseWorkingState({ filter }, REL_METADATA);

      expect(() =>
        setup({
          url: { filter },
          resolved,
          state: resolved.state,
          metadata: REL_METADATA,
          relationSources: {},
        }),
      ).toThrow('Relation filter on "role.name" has no entry in relationSources.');
    });

    // The binding must not swallow a failed lookup, so it surfaces as an unhandled rejection.
    const nodeProcess = (
      globalThis as unknown as {
        process: {
          on(event: string, listener: (reason: unknown) => void): void;
          off(event: string, listener: (reason: unknown) => void): void;
        };
      }
    ).process;

    it('does not catch a failed lookup: the table stays pending and never fetches', async () => {
      const unhandled: unknown[] = [];
      const onUnhandled = (reason: unknown): void => void unhandled.push(reason);
      nodeProcess.on('unhandledRejection', onUnhandled);
      const failure = new Error('lookup failed');
      const { binding, paginated } = relationSetup(() => Promise.reject(failure));

      await flush();
      nodeProcess.off('unhandledRejection', onUnhandled);

      expect(unhandled).toContain(failure);
      expect(binding.pending()).toBe(true);
      expect(paginated.refetch).not.toHaveBeenCalled();
      expect(toast.warning).not.toHaveBeenCalled();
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
