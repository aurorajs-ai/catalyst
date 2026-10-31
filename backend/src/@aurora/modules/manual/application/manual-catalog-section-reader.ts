import { Injectable } from '@nestjs/common';
import {
  ManualSectionReader,
  type ManualReadSection,
  type ManualSectionReadInput,
} from '../domain/index.js';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';

/** Serves the sections of the compiled manual, filtered by the principal's permissions. */
@Injectable()
export class ManualCatalogSectionReader extends ManualSectionReader {
  constructor(private readonly catalog: ManualCatalogService) {
    super();
  }

  async read({
    lang,
    sectionIds,
    permissions,
  }: ManualSectionReadInput): Promise<ManualReadSection[]> {
    const { sections } = this.catalog.get(lang);
    const byId = new Map(sections.map((section) => [section.id, section]));
    const result: ManualReadSection[] = [];

    for (const id of new Set(sectionIds)) {
      const section = byId.get(id);
      if (!section || !isManualChapterAllowed(section, permissions)) continue;
      result.push({
        id: section.id,
        chapterId: section.chapterId,
        title: section.title,
        text: section.text,
        actions: section.actions
          .filter((declared) => isManualChapterAllowed(declared, permissions))
          .map(({ permission: _permission, ...offered }) => offered),
      });
    }

    return result;
  }
}
