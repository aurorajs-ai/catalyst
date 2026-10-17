/**
 * Pure list logic behind `au-string-list`. No Angular, no DOM: the component holds the signals and
 * calls these functions, so the behaviour table of the spec is testable without rendering.
 */

export type DraftStatus = 'kept' | 'added' | 'removed';

export interface DraftItem {
  value: string;
  status: DraftStatus;
  /** Session sequence of an added entry; the highest one is listed first. */
  addedAt?: number;
}

export type InsertPosition = 'start' | 'end';

export interface AddOptions {
  insertPosition: InsertPosition;
  alphabetical: boolean;
  /** Returns the (already translated) rejection message, or null when the value is acceptable. */
  validator?: (value: string) => string | null;
}

export interface AddOutcome {
  items: DraftItem[];
  /** New values inserted. */
  added: string[];
  /** Values that were pending removal and are back to normal. */
  restored: string[];
  /** Values ignored because they are already in the list. */
  duplicates: string[];
  invalid: { value: string; message: string }[];
}

export interface DisplayOptions {
  sortable: boolean;
  alphabetical: boolean;
}

export const DEFAULT_SEPARATORS = /[\n,;]+/;

/** Splits a text into distinct, trimmed, non-empty entries (a single entry when `bulkAdd` is off). */
export function parseEntries(text: string, separators: RegExp, bulkAdd: boolean): string[] {
  const parts = bulkAdd ? text.split(separators) : [text];
  const entries = new Set<string>();

  for (const part of parts) {
    const trimmed = part.trim();

    if (trimmed !== '') {
      entries.add(trimmed);
    }
  }

  return [...entries];
}

/** Builds the working list from a value; `sessionAdded` maps the values to flag as new to their sequence. */
export function toDraft(
  value: readonly string[],
  sessionAdded?: ReadonlyMap<string, number>,
): DraftItem[] {
  return value.map((entry): DraftItem => {
    const addedAt = sessionAdded?.get(entry);

    return addedAt === undefined
      ? { value: entry, status: 'kept' }
      : { value: entry, status: 'added', addedAt };
  });
}

/** Runtime-locale, case- and accent-insensitive sort; the input is not mutated. */
export function sortAlphabetical(values: readonly string[]): string[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

  return [...values].sort((left, right) => collator.compare(left, right));
}

function sortItems(items: DraftItem[]): DraftItem[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

  return [...items].sort((left, right) => collator.compare(left.value, right.value));
}

export function addEntries(
  items: readonly DraftItem[],
  entries: readonly string[],
  options: AddOptions,
): AddOutcome {
  const outcome: AddOutcome = {
    items: [...items],
    added: [],
    restored: [],
    duplicates: [],
    invalid: [],
  };
  const fresh: DraftItem[] = [];

  for (const entry of entries) {
    const existingIndex = outcome.items.findIndex((item) => item.value === entry);

    if (existingIndex >= 0) {
      const existing = outcome.items[existingIndex];

      if (existing.status === 'removed') {
        outcome.items[existingIndex] = { ...existing, status: 'kept' };
        outcome.restored.push(entry);
      } else {
        outcome.duplicates.push(entry);
      }

      continue;
    }

    const message = options.validator?.(entry) ?? null;

    if (message !== null) {
      outcome.invalid.push({ value: entry, message });
      continue;
    }

    fresh.push({ value: entry, status: 'added' });
    outcome.added.push(entry);
  }

  const base = items.reduce((max, item) => Math.max(max, item.addedAt ?? 0), 0);

  // The first entry of a batch gets the highest sequence, so it is listed on top.
  fresh.forEach((item, index) => {
    item.addedAt = base + fresh.length - index;
  });

  const merged =
    options.insertPosition === 'start'
      ? [...fresh, ...outcome.items]
      : [...outcome.items, ...fresh];

  outcome.items = options.alphabetical ? sortItems(merged) : merged;

  return outcome;
}

/** Removes an entry: one added in this session disappears, any other is marked pending removal. */
export function removeItem(items: readonly DraftItem[], value: string): DraftItem[] {
  return items.flatMap((item): DraftItem[] => {
    if (item.value !== value) {
      return [item];
    }

    return item.status === 'added' ? [] : [{ ...item, status: 'removed' }];
  });
}

export function restoreItem(items: readonly DraftItem[], value: string): DraftItem[] {
  return items.map((item): DraftItem =>
    item.value === value && item.status === 'removed' ? { ...item, status: 'kept' } : item,
  );
}

export function restoreAllRemoved(items: readonly DraftItem[]): DraftItem[] {
  return items.map((item): DraftItem =>
    item.status === 'removed' ? { ...item, status: 'kept' } : item,
  );
}

/** The value Apply writes: the draft without pending removals, sorted when `alphabetical`. */
export function commitDraft(items: readonly DraftItem[], alphabetical: boolean): string[] {
  const values = items.filter((item) => item.status !== 'removed').map((item) => item.value);

  return alphabetical ? sortAlphabetical(values) : values;
}

/** Rows in the order the user sees them. */
export function displayRows(items: readonly DraftItem[], options: DisplayOptions): DraftItem[] {
  if (options.sortable || options.alphabetical) {
    return [...items];
  }

  const added = items
    .filter((item) => item.status === 'added')
    .sort((left, right) => (right.addedAt ?? 0) - (left.addedAt ?? 0));

  return [...added, ...items.filter((item) => item.status !== 'added')];
}

export function filterRows(rows: readonly DraftItem[], query: string): DraftItem[] {
  const needle = query.trim().toLowerCase();

  return needle === '' ? [...rows] : rows.filter((row) => row.value.toLowerCase().includes(needle));
}

export function summarize(items: readonly DraftItem[]): { added: number; removed: number } {
  return {
    added: items.filter((item) => item.status === 'added').length,
    removed: items.filter((item) => item.status === 'removed').length,
  };
}

/** Whether Apply would write something different from `original` (a reorder counts). */
export function hasChanges(
  items: readonly DraftItem[],
  original: readonly string[],
  alphabetical: boolean,
): boolean {
  const next = commitDraft(items, alphabetical);
  const previous = alphabetical ? sortAlphabetical(original) : original;

  return next.length !== previous.length || next.some((value, index) => value !== previous[index]);
}

/** The "Add" action row shows when at least one entry is missing from the list or pending removal (restore). */
export function canAdd(items: readonly DraftItem[], entries: readonly string[]): boolean {
  return entries.some(
    (entry) => !items.some((item) => item.value === entry && item.status !== 'removed'),
  );
}

export function bulkStats(
  items: readonly DraftItem[],
  entries: readonly string[],
): { total: number; existing: number; fresh: number } {
  const existing = entries.filter((entry) =>
    items.some((item) => item.value === entry && item.status !== 'removed'),
  ).length;

  return { total: entries.length, existing, fresh: entries.length - existing };
}
