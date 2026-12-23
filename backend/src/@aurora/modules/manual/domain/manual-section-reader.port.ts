export interface ManualSectionReadInput {
  lang: string;
  sectionIds: string[];
  /** The principal's `dPermissions.all`. */
  permissions: string[];
}

/** A guided action the principal may open; the screen permission is not exposed. */
export interface ManualReadAction {
  id: string;
  route: string;
  kind: 'open' | 'create';
  tourId?: string;
  label: string;
  /** Fields the assistant may fill when it opens this action, with the values each accepts. */
  prefill: { field: string; options: string[] }[];
  /** How the creation form opens; absent when the action declares none. */
  detailMode?: 'view' | 'dialog';
}

export interface ManualReadSection {
  id: string;
  chapterId: string;
  title: string;
  text: string;
  /** Title of the chapter the section belongs to; `null` for a general chapter. */
  screen: string | null;
  /** Route of the chapter; `null` for a general chapter. */
  route: string | null;
  /** Names the user follows to reach the section, as compiled; empty when it has none. */
  navPath: string[];
  /** Id of the section whose link added this one; `null` for a searched section. */
  linkedFrom: string | null;
  /** The chapter's guided actions whose route permission the principal holds. */
  actions: ManualReadAction[];
}

/**
 * Read-only view over the manual that a consumer outside `@aurora` can use to fetch sections by id
 * (HR-PORTS-001). The scaffold only offers what it owns; it binds nothing assistant-related.
 */
export abstract class ManualSectionReader {
  /**
   * The sections of `lang` named by `sectionIds` that the principal may open, in the order
   * requested and once each, followed by the sections their links point to (one hop, same
   * permission filter, once each, in the order of the searched sections and then of their links).
   * Unknown ids and ids the principal's permissions do not allow are dropped, never reported.
   */
  abstract read(input: ManualSectionReadInput): Promise<ManualReadSection[]>;

  /**
   * Every permission the manual of `lang` declares, once each: what a reading of the whole manual
   * with no principal holds, such as the preparation of a test case of the assistant.
   */
  abstract permissions(lang: string): string[];
}
