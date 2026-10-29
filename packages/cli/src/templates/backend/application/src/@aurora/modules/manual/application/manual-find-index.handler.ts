import { Injectable } from '@nestjs/common';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';

export interface ManualFindIndexInput {
  lang: string;
  /** The principal's `dPermissions.all`. */
  permissions: string[];
}

export interface ManualIndexChapter {
  id: string;
  title: string;
  route: string | null;
}

@Injectable()
export class ManualFindIndexHandler {
  constructor(private readonly catalog: ManualCatalogService) {}

  main({ lang, permissions }: ManualFindIndexInput): ManualIndexChapter[] {
    return this.catalog
      .get(lang)
      .index.filter((chapter) => isManualChapterAllowed(chapter, permissions))
      .map(({ id, title, route }) => ({ id, title, route }));
  }
}
