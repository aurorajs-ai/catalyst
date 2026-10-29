import { Injectable, NotFoundException } from '@nestjs/common';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';

export interface ManualFindChapterInput {
  lang: string;
  id: string;
  /** The principal's `dPermissions.all`. */
  permissions: string[];
}

export interface ManualChapterSection {
  id: string;
  title: string;
  html: string;
}

export interface ManualChapter {
  id: string;
  title: string;
  sections: ManualChapterSection[];
}

@Injectable()
export class ManualFindChapterHandler {
  constructor(private readonly catalog: ManualCatalogService) {}

  main({ lang, id, permissions }: ManualFindChapterInput): ManualChapter {
    const { index, sections } = this.catalog.get(lang);
    const chapter = index.find((entry) => entry.id === id);

    // One response for "does not exist" and "not yours": a forbidden chapter must not leak.
    if (!chapter || !isManualChapterAllowed(chapter, permissions)) {
      throw new NotFoundException('Manual chapter not found');
    }

    return {
      id: chapter.id,
      title: chapter.title,
      sections: chapter.sectionIds.flatMap((sectionId) => {
        const section = sections.find((entry) => entry.id === sectionId);
        return section ? [{ id: section.id, title: section.title, html: section.html }] : [];
      }),
    };
  }
}
