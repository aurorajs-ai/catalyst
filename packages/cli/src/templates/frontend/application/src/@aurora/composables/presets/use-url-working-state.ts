import {
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { ActivatedRoute, Router, type ParamMap } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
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
import { writeWorkingStateCopy } from '../../components/data-table/services/working-state-storage';
import type {
  RelationFilterSource,
  TableId,
  TableWorkingState,
} from '../../components/data-table/types';

/** The params this binding owns. `view` and foreign params are never read or written here. */
const OWNED_PARAM_KEYS = ['search', 'sort', 'page', 'size', 'filter'] as const;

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
  readonly resolved?: WorkingStateParseResult;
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
}

function readOwnedParams(map: ParamMap): WorkingStateParams {
  const params: WorkingStateParams = {};
  for (const key of OWNED_PARAM_KEYS) {
    const value = map.get(key);
    if (value !== null) params[key] = value;
  }
  return params;
}

function sameParams(a: WorkingStateParams, b: WorkingStateParams): boolean {
  return OWNED_PARAM_KEYS.every((key) => a[key] === b[key]);
}

/**
 * Binds the working state of a route-owning list to the URL query params and to the per-table
 * localStorage copy. The resolver already parsed the entry and the atoms were created hydrated,
 * so this only (1) rewrites the URL to the canonical form, (2) shows the notices, (3) follows
 * external query changes and (4) resolves a deferred filter. Writes replace the history entry.
 * MUST be called from an injection context.
 */
export function useUrlWorkingState(config: UrlWorkingStateConfig): UrlWorkingStateBinding {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const transloco = inject(TranslocoService);
  const destroyRef = inject(DestroyRef);
  const { paginated, metadata } = config;

  const deferredRaw = signal<string | undefined>(config.resolved?.deferredFilterRaw);
  const pendingRelationIds = signal(config.resolved?.pendingRelationIds);
  const searchDeferred = signal(
    config.resolved !== undefined && isSearchDeferred(metadata, config.resolved.state.search),
  );
  const pending = computed(
    () => (deferredRaw() !== undefined || searchDeferred()) && config.enabled(),
  );

  // What the URL carries, as far as this binding knows. Own writes update it synchronously so
  // that the router's echo is recognized and not re-applied as an external change. Read lazily:
  // a disabled (embedded) binding must never touch the route.
  let knownParams: WorkingStateParams | undefined;
  // Bumped by every accepted external change and every lookup start: a lookup that finishes under
  // an older value was overtaken and must not touch the table.
  let generation = 0;
  const known = (): WorkingStateParams =>
    (knownParams ??= readOwnedParams(route.snapshot.queryParamMap));

  function notify(issues: readonly WorkingStateIssue[]): void {
    const messages: string[] = [];
    if (issues.includes('filter')) messages.push(transloco.translate('InvalidFilterDiscarded'));
    if (issues.some((issue) => issue !== 'filter')) {
      messages.push(transloco.translate('InvalidTableParamsDropped'));
    }
    if (messages.length > 0) toast.warning(messages.join(' '));
  }

  function writeUrl(params: WorkingStateParams): void {
    if (sameParams(params, known())) return;
    knownParams = params;
    const queryParams: Record<string, string | null> = {};
    for (const key of OWNED_PARAM_KEYS) queryParams[key] = params[key] ?? null;
    void router.navigate([], {
      relativeTo: route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  const serialize = (state: TableWorkingState): WorkingStateParams =>
    serializeWorkingState(state, { defaultPageSize: metadata.defaultPageSize });

  // Notices of the entry parse, once, after the route has activated.
  let entryNoticeShown = false;
  effect(() => {
    if (!config.enabled() || entryNoticeShown) return;
    entryNoticeShown = true;
    notify(config.resolved?.issues ?? []);
  });

  const followQuery = (map: ParamMap): void => {
    if (!config.enabled()) return;
    const incoming = readOwnedParams(map);
    if (sameParams(incoming, known())) return;
    knownParams = incoming;

    const hasParams = OWNED_PARAM_KEYS.some((key) => incoming[key] !== undefined);
    if (!hasParams) {
      // Re-entering the same list without params: the current state is what the user left, and
      // a lookup in flight stays valid because the deferred state is not replaced.
      writeUrl(serialize(paginated.workingState()));
      return;
    }
    generation += 1;

    const result = parseWorkingState(incoming, metadata, config.valueRules);
    notify(result.issues);
    const waitsForSearch = isSearchDeferred(metadata, result.state.search);
    deferredRaw.set(result.deferredFilterRaw);
    pendingRelationIds.set(result.pendingRelationIds);
    searchDeferred.set(waitsForSearch);
    paginated.hydrate(result.state);
    if (result.filter !== 'deferred' && !waitsForSearch) void paginated.refetch();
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
    const state = paginated.workingState();
    if (!config.enabled() || pending()) return;
    const params = serialize(state);
    writeWorkingStateCopy(config.tableId, params);
    writeUrl(params);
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
            notify(['filter']);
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

  return { pending };
}
