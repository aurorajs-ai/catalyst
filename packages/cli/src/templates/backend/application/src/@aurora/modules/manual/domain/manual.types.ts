/**
 * Shapes of the JSON that `scripts/manual/compile.ts` writes into `assets/manual/`. They mirror
 * the script's own `ManualSection` / `ManualIndexEntry`; the backend does not import the script,
 * the JSON files are the contract between the two.
 */
export interface ManualSectionRecord {
  id: string;
  chapterId: string;
  route: string | null;
  /** Permission of the screen the section documents; `null` for general chapters. */
  permission: string | null;
  title: string;
  html: string;
  text: string;
}

export interface ManualIndexRecord {
  id: string;
  title: string;
  route: string | null;
  /** Permission of the screen the chapter documents; `null` for general chapters. */
  permission: string | null;
  sectionIds: string[];
}

export interface ManualLanguage {
  /** Chapters in reading order. */
  index: ManualIndexRecord[];
  sections: ManualSectionRecord[];
}

/** Compiled manual per language code. A language without files is simply absent. */
export type ManualCatalog = ReadonlyMap<string, ManualLanguage>;
