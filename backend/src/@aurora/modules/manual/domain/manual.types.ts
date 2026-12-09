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
  /** Fields the assistant may fill with the values each accepts, computed by the compile from the module YAML; empty when nothing is fillable. */
  prefill: ManualPrefillFieldRecord[];
  /** How the creation form opens (`view`: its own page at `<route>/new`; `dialog`: over the list), read by the compile from `front.detailMode`; absent on `open` actions and on routes with no module YAML. */
  detailMode?: 'view' | 'dialog';
}

/** Options are wire strings: the enum literals, or `'true'`/`'false'` for a boolean. */
export interface ManualPrefillFieldRecord {
  field: string;
  options: string[];
}

/**
 * Target of a `/manual/...` link, resolved by the compiler within the section's language:
 * `sectionId` for an anchored link, `chapterId` for a link without anchor.
 */
export type ManualLink = { sectionId: string } | { chapterId: string };

export interface ManualSectionRecord {
  id: string;
  chapterId: string;
  route: string | null;
  /** Permission of the screen the section documents; `null` for general chapters. */
  permission: string | null;
  /** Guided actions of the chapter's route (`actions.yaml`); empty when it declares none. */
  actions: ManualActionRecord[];
  /** Manual links of the section in document order, without repeats. */
  links: ManualLink[];
  /** Names the user follows to reach the section, in the language of the manual; empty when none. */
  navPath: string[];
  title: string;
  html: string;
  text: string;
}

export interface ManualTourStepRecord {
  /** Full value of a `data-tour` attribute (bounded-context tour) or a bare role (general tour). */
  target: string;
  title: string;
  text: string;
}

export interface ManualTourRecord {
  /** The id of the chapter that documents the screen; `general.<screen>` for a general tour. */
  id: string;
  /** Title of the chapter that holds the tour. */
  title: string;
  /** Screen kind of a general tour (`list` or `form`); `null` for a bounded-context tour. */
  screen: string | null;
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
  /** Guided actions of the chapter's route (`actions.yaml`); empty when it declares none. */
  actions: ManualActionRecord[];
}

export interface ManualLanguage {
  /** Chapters in reading order. */
  index: ManualIndexRecord[];
  sections: ManualSectionRecord[];
}

/** Compiled manual per language code. A language without files is simply absent. */
export type ManualCatalog = ReadonlyMap<string, ManualLanguage>;
