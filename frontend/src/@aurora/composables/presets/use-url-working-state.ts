import {
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, type ParamMap } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { take } from 'rxjs';
import {
  isSearchDeferred,
  parseWorkingState,
  type ValueRules,
  type WorkingStateIssue,
  type WorkingStateMetadata,
  type WorkingStateParams,
  type WorkingStateParseResult,
} from '../../components/data-table/lib/parse-working-state';
import { serializeWorkingState } from '../../components/data-table/lib/serialize-working-state';
import {
  DataTableViewsStore,
  type SavedTableView,
  type TableViewsSnapshot,
} from '../../components/data-table/services/data-table-views-store';
import { writeWorkingStateCopy } from '../../components/data-table/services/working-state-storage';
import type {
  RelationFilterSource,
  TableId,
  TableWorkingState,
} from '../../components/data-table/types';

/** The params this binding always owns. `view` joins them only with a views store. */
const BASE_PARAM_KEYS = ['search', 'sort', 'page', 'size', 'filter'] as const;

type ParamKey = keyof WorkingStateParams;

/** Where a parsed state came from: it decides which notice an invalid filter shows. */
type NoticeOrigin = 'link' | 'view';

/** The slice of `PaginatedDataTable` the binding needs. */
export interface UrlWorkingStateTable {
  readonly workingState: Signal<TableWorkingState>;
  hydrate(state: TableWorkingState): void;
  refetch(): Promise<void>;
}

export interface UrlWorkingStateConfig {
  readonly tableId: TableId;
  readonly paginated: UrlWorkingStateTable;
  /** Allow-list used to parse external query changes. */
  readonly metadata: WorkingStateMetadata;
  readonly valueRules?: ValueRules;
  /** The route resolver's parse of this entry (URL params or the stored copy); absent when embedded. */
  readonly resolved?: WorkingStateParseResult & {
    /** A new session in an application with views: the first fetch waits for the active view. */
    readonly awaitsActiveView?: boolean;
  };
  /**
   * Evaluated inside effects. False for a list that does not own its route (embed): the binding
   * then neither reads nor writes the URL nor the stored copy.
   */
  readonly enabled: () => boolean;
  /**
   * Metadata that includes the columns that arrive late (custom fields), or `undefined` while they
   * have not loaded. Resolves a `deferred` filter once it returns metadata.
   */
  readonly deferredMetadata?: () => WorkingStateMetadata | undefined;
  /**
   * Relation data sources by filter column id. A filter with relation leaves is only restored
   * after `findByIds` confirms that every id still exists, so a restored filter never changes
   * its result afterwards.
   */
  readonly relationSources?: Readonly<Record<string, RelationFilterSource>>;
}

export interface UrlWorkingStateBinding {
  /** True while a deferred filter waits for its columns: the table must show its loading state. */
  readonly pending: Signal<boolean>;
  /** The view the list is on; `null` is «Vista predeterminada». Always `null` without a views store. */
  readonly activeViewId: Signal<string | null>;
  /** The views visible to the account; `undefined` until the first load (and always without a store). */
  readonly views: Signal<TableViewsSnapshot | undefined>;
  /**
   * The stored view a new session started from, set once it is applied; `undefined` otherwise
   * (no active view, «Vista predeterminada», a missing view, or a start from the URL or the copy).
   * The views manager applies its columns, which the working state does not own.
   */
  readonly entryView: Signal<SavedTableView | undefined>;
  /** The current serialized state, `view` excluded: what a view saves and is compared against. */
  readonly params: Signal<WorkingStateParams>;
  /**
   * Applies a view's filter and sort (`null`: none) keeping search, page and size, and makes it the
   * active view in the URL, the copy and the server. Columns are the caller's.
   */
  applyView(view: SavedTableView | null): void;
  /** Records `viewId` as active without touching the table: its state already is the list's. */
  markActive(viewId: string | null): void;
  reloadViews(): void;
}

function readOwnedParams(map: ParamMap, keys: readonly ParamKey[]): WorkingStateParams {
  const params: WorkingStateParams = {};
  for (const key of keys) {
    const value = map.get(key);
    if (value !== null) params[key] = value;
  }
  return params;
}

function sameParams(
  a: WorkingStateParams,
  b: WorkingStateParams,
  keys: readonly ParamKey[],
): boolean {
  return keys.every((key) => a[key] === b[key]);
}

/**
 * Binds the working state of a route-owning list to the URL query params and to the per-table
 * session copy. The resolver already parsed the entry and the atoms were created hydrated,
 * so this only (1) rewrites the URL to the canonical form, (2) shows the notices, (3) follows
 * external query changes and (4) resolves a deferred filter. Writes replace the history entry.
 * MUST be called from an injection context.
 */
export function useUrlWorkingState(config: UrlWorkingStateConfig): UrlWorkingStateBinding {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const transloco = inject(TranslocoService);
  const destroyRef = inject(DestroyRef);
  const viewsStore = inject(DataTableViewsStore);
  const { paginated, metadata } = config;

  const viewsAvailable = viewsStore.available;
  const ownedKeys: readonly ParamKey[] = viewsAvailable
    ? [...BASE_PARAM_KEYS, 'view']
    : BASE_PARAM_KEYS;
  const activeViewId = signal<string | null>(
    viewsAvailable ? (config.resolved?.view ?? null) : null,
  );
  const views = signal<TableViewsSnapshot | undefined>(undefined);
  const entryView = signal<SavedTableView | undefined>(undefined);
  const awaitingActiveView = signal(config.resolved?.awaitsActiveView === true);
  // The last view this session chose (`markActive`): its `setActive` may not be in a snapshot that
  // was read before the mutation landed, so the server pointer alone cannot vouch for it.
  let chosenViewId: string | null = null;

  const deferredRaw = signal<string | undefined>(config.resolved?.deferredFilterRaw);
  const pendingRelationIds = signal(config.resolved?.pendingRelationIds);
  const searchDeferred = signal(
    config.resolved !== undefined && isSearchDeferred(metadata, config.resolved.state.search),
  );
  const pending = computed(
    () =>
      (deferredRaw() !== undefined || searchDeferred() || awaitingActiveView()) && config.enabled(),
  );
  // Kept with the deferred state so a relation id found missing later shows the right notice.
  let deferredOrigin: NoticeOrigin = 'link';

  // What the URL carries, as far as this binding knows. Own writes update it synchronously so
  // that the router's echo is recognized and not re-applied as an external change. Read lazily:
  // a disabled (embedded) binding must never touch the route.
  let knownParams: WorkingStateParams | undefined;
  // Bumped by every accepted external change and every lookup start: a lookup that finishes under
  // an older value was overtaken and must not touch the table.
  let generation = 0;
  const known = (): WorkingStateParams =>
    (knownParams ??= readOwnedParams(route.snapshot.queryParamMap, ownedKeys));

  function notify(issues: readonly WorkingStateIssue[], origin: NoticeOrigin): void {
    const messages: string[] = [];
    if (issues.includes('filter')) {
      messages.push(
        transloco.translate(
          origin === 'view' ? 'TableViews.InvalidFilterDiscarded' : 'InvalidFilterDiscarded',
        ),
      );
    }
    if (issues.some((issue) => issue !== 'filter')) {
      messages.push(transloco.translate('InvalidTableParamsDropped'));
    }
    if (messages.length > 0) toast.warning(messages.join(' '));
  }

  function writeUrl(params: WorkingStateParams): void {
    if (sameParams(params, known(), ownedKeys)) return;
    knownParams = params;
    const queryParams: Record<string, string | null> = {};
    for (const key of ownedKeys) queryParams[key] = params[key] ?? null;
    void router.navigate([], {
      relativeTo: route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  const serialize = (state: TableWorkingState): WorkingStateParams =>
    serializeWorkingState(state, { defaultPageSize: metadata.defaultPageSize });

  const params = computed(() => serialize(paginated.workingState()));

  // The URL and the copy carry the active view beside the state; without a store `view` is inert.
  const withView = (state: WorkingStateParams): WorkingStateParams => {
    const id = activeViewId();
    return viewsAvailable && id !== null ? { ...state, view: id } : state;
  };

  /** One path for a link and a view: parse, notify, set the deferred state, hydrate, refetch. */
  function applyParams(incoming: WorkingStateParams, origin: NoticeOrigin): void {
    generation += 1;
    const result = parseWorkingState(incoming, metadata, config.valueRules);
    notify(result.issues, origin);
    const waitsForSearch = isSearchDeferred(metadata, result.state.search);
    deferredOrigin = origin;
    deferredRaw.set(result.deferredFilterRaw);
    pendingRelationIds.set(result.pendingRelationIds);
    searchDeferred.set(waitsForSearch);
    paginated.hydrate(result.state);
    if (result.filter !== 'deferred' && !waitsForSearch) void paginated.refetch();
  }

  function applyView(view: SavedTableView | null): void {
    // `hydrate` does not reset the page, so a view never moves search, page or size.
    applyParams({ ...params(), filter: view?.state.filter, sort: view?.state.sort }, 'view');
    markActive(view?.id ?? null);
  }

  function markActive(viewId: string | null): void {
    // A choice made before the snapshot arrives ends the wait: the server's view must not override it.
    awaitingActiveView.set(false);
    chosenViewId = viewId;
    activeViewId.set(viewId);
    viewsStore.setActive(config.tableId, viewId);
  }

  function loadViews(): void {
    viewsStore
      .list(config.tableId)
      .pipe(take(1), takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (snapshot) => views.set(snapshot),
        error: () => {
          toast.warning(transloco.translate('TableViews.ViewsUnavailable'));
          // A new session waits for the views: without them the list loads with its own state.
          const awaiting = awaitingActiveView();
          awaitingActiveView.set(false);
          if (awaiting) void paginated.refetch();
        },
      });
  }

  // Notices of the entry parse, once, after the route has activated.
  let entryNoticeShown = false;
  effect(() => {
    if (!config.enabled() || entryNoticeShown) return;
    entryNoticeShown = true;
    notify(config.resolved?.issues ?? [], 'link');
  });

  const followQuery = (map: ParamMap): void => {
    if (!config.enabled()) return;
    const incoming = readOwnedParams(map, ownedKeys);
    if (sameParams(incoming, known(), ownedKeys)) return;
    knownParams = incoming;

    const hasParams = ownedKeys.some((key) => incoming[key] !== undefined);
    if (!hasParams) {
      // Re-entering the same list without params: the current state is what the user left, and
      // a lookup in flight stays valid because the deferred state is not replaced.
      writeUrl(withView(params()));
      return;
    }
    if (viewsAvailable) {
      activeViewId.set(incoming.view ?? null);
    }
    applyParams(incoming, 'link');
  };

  // Subscribes once, the first time the binding is enabled; `route.queryParamMap` is not touched
  // before that. Declared before the write effect: its first emission must be compared with the
  // URL as it was before this binding wrote anything.
  let subscribed = false;
  effect(() => {
    if (!config.enabled() || subscribed) return;
    subscribed = true;
    untracked(() => {
      const subscription = route.queryParamMap.subscribe(followQuery);
      destroyRef.onDestroy(() => subscription.unsubscribe());
    });
  });

  // Canonical URL and stored copy follow the state. While a deferred filter is pending the state
  // has no filter yet, so writing would erase it from the URL and from the copy.
  effect(() => {
    const written = withView(params());
    if (!config.enabled() || pending()) return;
    writeWorkingStateCopy(config.tableId, written);
    writeUrl(written);
  });

  // The snapshot loads once, the first time the binding is enabled with a views store.
  let viewsRequested = false;
  effect(() => {
    if (!viewsAvailable || !config.enabled() || viewsRequested) return;
    viewsRequested = true;
    untracked(loadViews);
  });

  // Reacts to a snapshot, never to `activeViewId`: a view just saved is marked active before the
  // reload that contains it arrives, and must not read as missing. A view missing from the
  // snapshot falls back to «Vista predeterminada» only when it is the account's own (its server
  // pointer, or chosen in this session); any other id came from a link and is just dropped from
  // the URL.
  effect(() => {
    const snapshot = views();
    if (snapshot === undefined || !config.enabled()) return;
    untracked(() => {
      const awaiting = awaitingActiveView();
      awaitingActiveView.set(false);
      const id = awaiting ? snapshot.activeViewId : activeViewId();
      if (id === null) {
        if (awaiting) void paginated.refetch();
        return;
      }
      const view = snapshot.views.find((candidate) => candidate.id === id);
      const own = id === snapshot.activeViewId || id === chosenViewId;
      if (view === undefined && !own) {
        activeViewId.set(null);
      } else if (view === undefined) {
        applyView(null);
        toast.warning(transloco.translate('TableViews.ActiveViewUnavailable'));
      } else if (awaiting) {
        // The server already holds it as active: no `setActive`.
        activeViewId.set(id);
        applyParams({ ...params(), filter: view.state.filter, sort: view.state.sort }, 'view');
        entryView.set(view);
      }
    });
  });

  function relationSourceOf(columnId: string): RelationFilterSource {
    const source = config.relationSources?.[columnId];
    if (source === undefined) {
      throw new Error(`Relation filter on "${columnId}" has no entry in relationSources.`);
    }
    return source;
  }

  // A deferred filter is parsed once its columns exist, and its relation ids once they were
  // looked up; a deferred search needs no parsing. Either way the first fetch runs once, with
  // every column the table can search.
  effect(() => {
    const raw = deferredRaw();
    if ((raw === undefined && !searchDeferred()) || !config.enabled()) return;
    const lateMetadata = config.deferredMetadata ? config.deferredMetadata() : metadata;
    // Tracked: every re-parse yields a new map, which restarts the lookup even when `raw` is the
    // same string.
    const lookups = raw === undefined ? undefined : pendingRelationIds();
    if (lateMetadata === undefined) return;

    untracked(() => {
      const lookupGeneration = ++generation;

      const finish = (relationIds?: ReadonlySet<string>): void => {
        if (lookupGeneration !== generation) return;
        if (raw !== undefined) {
          const result = parseWorkingState(
            { filter: raw },
            relationIds === undefined ? lateMetadata : { ...lateMetadata, relationIds },
            config.valueRules,
          );
          if (result.filter === 'valid') {
            paginated.hydrate({ ...paginated.workingState(), filter: result.state.filter });
          } else {
            notify(['filter'], deferredOrigin);
          }
        }
        deferredRaw.set(undefined);
        pendingRelationIds.set(undefined);
        searchDeferred.set(false);
        void paginated.refetch();
      };

      if (lookups === undefined) {
        finish();
        return;
      }

      // A failed lookup is not caught: it surfaces, and the table keeps its loading state.
      void Promise.all(
        [...lookups].map(([columnId, ids]) => relationSourceOf(columnId).findByIds(ids)),
      ).then((found) => finish(new Set(found.flatMap((ids) => [...ids]))));
    });
  });

  return {
    pending,
    activeViewId: activeViewId.asReadonly(),
    views: views.asReadonly(),
    entryView: entryView.asReadonly(),
    params,
    applyView,
    markActive,
    reloadViews: loadViews,
  };
}
