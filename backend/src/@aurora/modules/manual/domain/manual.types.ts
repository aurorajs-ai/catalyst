/**
 * Shapes of the JSON that `scripts/manual/compile.ts` writes into `assets/manual/`. They mirror
 * the script's own `ManualSection` / `ManualIndexEntry`; the backend does not import the script,
 * the JSON files are the contract between the two.
 */
export interface ManualActionRecord {
  id: string;
  route: string;
  kind: 'open' | 'create';
  tourId?: string;
  /** Already resolved to the language of the file. */
  label: string;
  /** Permission of the route in the navigation tree; `null` when it declares none. */
  permission: string | null;
}

export interface ManualSectionRecord {
  id: string;
  chapterId: string;
  route: string | null;
  /** Permission of the screen the section documents; `null` for general chapters. */
  permission: string | null;
  /** Guided actions of the chapter's route (`actions.yaml`); empty when it declares none. */
  actions: ManualActionRecord[];
  title: string;
  html: string;
  text: string;
}

export interface ManualTourStepRecord {
  /** Full value of a `data-tour` attribute on the screen. */
  target: string;
  title: string;
  text: string;
}

export interface ManualTourRecord {
  /** The id of the chapter that documents the screen. */
  id: string;
  steps: ManualTourStepRecord[];
}

export interface ManualIndexRecord {
  id: string;
  title: string;
  route: string | null;
  /** Permission of the screen the chapter documents; `null` for general chapters. */
  permission: string | null;
  sectionIds: string[];
  /** Guided tour of the screen; `null` when the chapter has none. */
  tour: ManualTourRecord | null;
}

export interface ManualLanguage {
  /** Chapters in reading order. */
  index: ManualIndexRecord[];
  sections: ManualSectionRecord[];
}

/** Compiled manual per language code. A language without files is simply absent. */
export type ManualCatalog = ReadonlyMap<string, ManualLanguage>;
