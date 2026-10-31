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
}

export interface ManualReadSection {
  id: string;
  chapterId: string;
  title: string;
  text: string;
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
   * requested and once each. Unknown ids and ids the principal's permissions do not allow are
   * dropped, never reported.
   */
  abstract read(input: ManualSectionReadInput): Promise<ManualReadSection[]>;
}
