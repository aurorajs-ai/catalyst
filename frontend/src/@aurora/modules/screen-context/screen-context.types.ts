export type ScreenContextSection = 'status' | 'issues' | 'actions' | 'facts' | 'rows';

export interface ScreenStatus {
  label: string;
}

export interface ScreenAction {
  label: string;
  /** The screen shows the action right now. */
  available: boolean;
  /** Translated names of the conditions that are not met. */
  missingConditions: string[];
}

export interface ScreenFact {
  label: string;
  value: string;
}

export interface ScreenRow {
  label: string;
  warnings: string[];
}

export interface ScreenTable {
  label: string;
  /** Total rows of the table, warned or not. */
  count: number;
  /** Only the rows that carry warnings. */
  rows: ScreenRow[];
}

export interface ScreenContextSections {
  status: ScreenStatus;
  issues: string[];
  actions: ScreenAction[];
  facts: ScreenFact[];
  rows: ScreenTable[];
}

/** A reader returns `null` when the section has nothing to say yet (no record loaded). */
export type ScreenContextContribution = {
  [K in ScreenContextSection]?: () => ScreenContextSections[K] | null;
};

/** Same shape as the `ToolsAssistantScreenInput` wire input. */
export type ScreenContextSnapshot = { screenId: string } & Partial<ScreenContextSections>;
