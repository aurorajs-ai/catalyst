import { Injectable } from '@nestjs/common';
import {
  ManualSectionReader,
  type ManualReadSection,
  type ManualSectionReadInput,
  type ManualSectionRecord,
} from '../domain/index.js';
import { ManualCatalogService } from '../infrastructure/index.js';
import { isManualChapterAllowed } from './manual-chapter-access.js';

// The compiler gives the text before the first H2 this slug (`INTRO_SLUG` in `scripts/manual/compile.ts`).
const INTRO_SLUG = 'intro';

/**
 * Serves the sections of the compiled manual, filtered by the principal's permissions. After the
 * searched sections it adds, one hop, the targets of their links (D16 of `add-help-center-assistant`).
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-004 — each section carries only the actions whose screen
 *   permission the principal holds, each with the fields the assistant may prefill.
 */
@Injectable()
export class ManualCatalogSectionReader extends ManualSectionReader {
  constructor(private readonly catalog: ManualCatalogService) {
    super();
  }

  permissions(lang: string): string[] {
    const declared = this.catalog
      .get(lang)
      .sections.flatMap((section) => [section, ...section.actions])
      .flatMap(({ permission }) => permission ?? []);

    return [...new Set(declared)];
  }

  async read({
    lang,
    sectionIds,
    permissions,
  }: ManualSectionReadInput): Promise<ManualReadSection[]> {
    const { sections, index } = this.catalog.get(lang);
    const byId = new Map(sections.map((section) => [section.id, section]));
    const chapters = new Map(index.map((chapter) => [chapter.id, chapter]));

    const toRead = (
      section: ManualSectionRecord,
      linkedFrom: string | null,
    ): ManualReadSection => ({
      id: section.id,
      chapterId: section.chapterId,
      title: section.title,
      text: section.text,
      screen: section.route === null ? null : (chapters.get(section.chapterId)?.title ?? null),
      route: section.route,
      navPath: section.navPath,
      linkedFrom,
      actions: section.actions
        .filter((declared) => isManualChapterAllowed(declared, permissions))
        .map(({ permission: _permission, ...offered }) => offered),
    });

    const targetsOf = (link: ManualSectionRecord['links'][number]): ManualSectionRecord[] => {
      if ('sectionId' in link) return [link.sectionId].flatMap((id) => byId.get(id) ?? []);
      const chapter = chapters.get(link.chapterId);
      if (!chapter) return [];
      // A general chapter holds the common steps; of a screen chapter only the introduction comes in.
      const ids = chapter.route === null ? chapter.sectionIds : [`${link.chapterId}.${INTRO_SLUG}`];
      return ids.flatMap((id) => byId.get(id) ?? []);
    };

    const searched: ManualSectionRecord[] = [];
    for (const id of new Set(sectionIds)) {
      const section = byId.get(id);
      if (section && isManualChapterAllowed(section, permissions)) searched.push(section);
    }

    const seen = new Set(searched.map(({ id }) => id));
    const added: ManualReadSection[] = [];
    for (const origin of searched) {
      for (const link of origin.links) {
        for (const target of targetsOf(link)) {
          if (seen.has(target.id) || !isManualChapterAllowed(target, permissions)) continue;
          seen.add(target.id);
          added.push(toRead(target, origin.id));
        }
      }
    }

    return [...searched.map((section) => toRead(section, null)), ...added];
  }
}
