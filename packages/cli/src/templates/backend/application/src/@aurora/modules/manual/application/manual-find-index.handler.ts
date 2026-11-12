import { Injectable } from '@nestjs/common';
import type { ManualActionRecord, ManualTourRecord } from '../domain/index.js';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';

export interface ManualFindIndexInput {
  lang: string;
  /** The principal's `dPermissions.all`. */
  permissions: string[];
}

/** A guided action as the client sees it: the permission stays behind (the chapter's filter covers it) and so does `prefill`. */
export type ManualIndexAction = Omit<ManualActionRecord, 'permission' | 'prefill'>;

export interface ManualIndexChapter {
  id: string;
  title: string;
  route: string | null;
  tour: ManualTourRecord | null;
  actions: ManualIndexAction[];
}

@Injectable()
export class ManualFindIndexHandler {
  constructor(private readonly catalog: ManualCatalogService) {}

  main({ lang, permissions }: ManualFindIndexInput): ManualIndexChapter[] {
    return this.catalog
      .get(lang)
      .index.filter((chapter) => isManualChapterAllowed(chapter, permissions))
      .map(({ id, title, route, tour, actions }) => ({
        id,
        title,
        route,
        tour,
        actions: actions.map(({ id, route, kind, tourId, label, detailMode }) => ({
          id,
          route,
          kind,
          tourId,
          label,
          detailMode,
        })),
      }));
  }
}
