import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ManualSearchEngine } from '../domain/index.js';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';
import { logManualSearchFailure } from './manual-search-log.js';

const MAX_RESULTS = 20;

export interface ManualSearchInput {
  lang: string;
  query: string;
  /** The principal's `dPermissions.all`. */
  permissions: string[];
  /**
   * Whether a search with no result writes the failed-search line (default `true`). A caller whose
   * query is a private question (the assistant chat) passes `false`, so its text never reaches a log.
   */
  isFailureLogged?: boolean;
  /**
   * Route of the screen on display. The hits of the sections documenting it come first, in their
   * own order, then every other hit in its order: a ranking, never a filter.
   */
  route?: string;
}

export interface ManualSearchResult {
  id: string;
  chapterId: string;
  title: string;
  route: string | null;
  excerpt: string;
}

/**
 * Stable partition: the hits of the screen at `route` first, each group in its original order. A
 * deeper path (`/tools/key-value/new`, `/tools/key-value/edit/1`) is a form of that screen.
 */
function openScreenFirst(hits: ManualSearchResult[], route: string): ManualSearchResult[] {
  const isOpen = (hit: ManualSearchResult): boolean =>
    hit.route !== null && (route === hit.route || route.startsWith(`${hit.route}/`));
  return [...hits.filter(isOpen), ...hits.filter((hit) => !isOpen(hit))];
}

@Injectable()
export class ManualSearchHandler implements OnApplicationBootstrap {
  constructor(
    private readonly catalog: ManualCatalogService,
    private readonly engine: ManualSearchEngine,
  ) {}

  // Bootstrap, not module init: the catalog loads the JSON in its own `onModuleInit`.
  async onApplicationBootstrap(): Promise<void> {
    for (const lang of this.catalog.languages()) {
      await this.engine.index(
        lang,
        this.catalog.get(lang).sections.map(({ id, title, text }) => ({ id, title, text })),
      );
    }
  }

  async main({
    lang,
    query,
    permissions,
    isFailureLogged = true,
    route,
  }: ManualSearchInput): Promise<ManualSearchResult[]> {
    const term = query.trim();
    if (!term) return [];

    const { sections } = this.catalog.get(lang);
    const permitted: ManualSearchResult[] = [];

    for (const hit of await this.engine.search(lang, term)) {
      const section = sections.find((entry) => entry.id === hit.id);
      if (!section || !isManualChapterAllowed(section, permissions)) continue;
      permitted.push({
        id: section.id,
        chapterId: section.chapterId,
        title: section.title,
        route: section.route,
        excerpt: hit.excerpt,
      });
    }

    // The cap comes after the reordering, or the open screen's hits could fall past it. The engine
    // stays a pure relevance ranking: where the user is open belongs to the request, not to it.
    const results = (route ? openScreenFirst(permitted, route) : permitted).slice(0, MAX_RESULTS);

    if (results.length === 0 && isFailureLogged) logManualSearchFailure('no-result', lang, term);
    return results;
  }
}
