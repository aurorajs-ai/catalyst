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
}

export interface ManualSearchResult {
  id: string;
  chapterId: string;
  title: string;
  route: string | null;
  excerpt: string;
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
  }: ManualSearchInput): Promise<ManualSearchResult[]> {
    const term = query.trim();
    if (!term) return [];

    const { sections } = this.catalog.get(lang);
    const results: ManualSearchResult[] = [];

    for (const hit of await this.engine.search(lang, term)) {
      const section = sections.find((entry) => entry.id === hit.id);
      if (!section || !isManualChapterAllowed(section, permissions)) continue;
      results.push({
        id: section.id,
        chapterId: section.chapterId,
        title: section.title,
        route: section.route,
        excerpt: hit.excerpt,
      });
      if (results.length === MAX_RESULTS) break;
    }

    if (results.length === 0 && isFailureLogged) logManualSearchFailure('no-result', lang, term);
    return results;
  }
}
