import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ManualSearchEngine, type ManualSectionRecord } from '../domain/index.js';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';
import { logManualSearchFailure } from './manual-search-log.js';

const MAX_RESULTS = 20;
/** Length of the excerpt of an open-screen section the engine did not match: its opening text. */
const OPEN_SCREEN_EXCERPT_LENGTH = 180;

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
   * own order, then its sections the query did not match, in manual order, then every other hit in
   * its order. A question that points at the screen without naming it («¿cómo borro uno?») shares
   * no word with the section that answers it, so a ranking of the hits alone never sends it.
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
 * Route of the screen on display: the longest section route equal to `route` or a parent of it. A
 * deeper path (`/tools/key-value/edit/1`) is a form of its screen, while `/reporting/report` is its
 * own screen, never `/reporting`. The same rule opens the chapter of the help panel.
 */
function openScreenRoute(sections: ManualSectionRecord[], route: string): string | null {
  let open: string | null = null;
  for (const { route: sectionRoute } of sections) {
    if (sectionRoute === null || (open !== null && sectionRoute.length <= open.length)) continue;
    if (route === sectionRoute || route.startsWith(`${sectionRoute}/`)) open = sectionRoute;
  }
  return open;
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

    // The cap comes after the open screen's sections, or they could fall past it. The engine stays
    // a pure relevance ranking: where the user is open belongs to the request, not to it.
    const results = (
      route ? openScreenFirst(permitted, sections, route, permissions) : permitted
    ).slice(0, MAX_RESULTS);

    // A search fails when no word matched a readable section; the open screen's sections added
    // after it do not answer the query, so they never hide a gap of the manual.
    if (permitted.length === 0 && isFailureLogged) logManualSearchFailure('no-result', lang, term);
    return results;
  }
}

/**
 * The open screen's hits, then its readable sections the query did not match (in manual order),
 * then every other hit: each group keeps its order.
 */
function openScreenFirst(
  hits: ManualSearchResult[],
  sections: ManualSectionRecord[],
  route: string,
  permissions: string[],
): ManualSearchResult[] {
  const open = openScreenRoute(sections, route);
  if (open === null) return hits;
  const openHits = hits.filter((hit) => hit.route === open);
  const unmatched = sections
    .filter(
      (section) =>
        section.route === open &&
        isManualChapterAllowed(section, permissions) &&
        !hits.some((hit) => hit.id === section.id),
    )
    .map((section) => ({
      id: section.id,
      chapterId: section.chapterId,
      title: section.title,
      route: section.route,
      excerpt: section.text.slice(0, OPEN_SCREEN_EXCERPT_LENGTH),
    }));
  return [...openHits, ...unmatched, ...hits.filter((hit) => hit.route !== open)];
}
