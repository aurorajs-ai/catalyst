export type StringListMode = 'dialog' | 'inline';

/**
 * Every visible or announced text of `au-string-list`. The component never imports a translation
 * library: the consumer passes a `Partial<StringListTexts>` and the rest falls back to English.
 * Texts that carry a count or a value are functions of it.
 */
export interface StringListTexts {
  itemsInList: (n: number) => string;
  emptyList: string;
  previewMore: (n: number) => string;
  add: string;
  view: string;
  description: string;
  descriptionBulk: string;
  searchPlaceholder: string;
  clearSearch: string;
  bulkAdd: string;
  bulkPlaceholder: string;
  bulkHint: string;
  bulkDetected: (n: number) => string;
  bulkExisting: (n: number) => string;
  addCount: (n: number) => string;
  back: string;
  addValue: (value: string) => string;
  addMany: (n: number) => string;
  itemCount: (n: number) => string;
  matchCount: (matches: number, total: number) => string;
  noMatches: string;
  inlineHint: string;
  show: string;
  newBadge: string;
  remove: string;
  undo: string;
  restoreRemoved: string;
  removedValue: (value: string) => string;
  duplicate: (value: string) => string;
  allDuplicates: string;
  added: (n: number) => string;
  duplicatesIgnored: (n: number) => string;
  invalidIgnored: (n: number) => string;
  addedCount: (n: number) => string;
  removedCount: (n: number) => string;
  noChanges: string;
  reordered: string;
  cancel: string;
  apply: string;
  reorder: (value: string) => string;
  moved: (position: number, total: number) => string;
}

const plural = (n: number, one: string, other: string): string =>
  n === 1 ? one : other.replace('{n}', String(n));

export const STRING_LIST_DEFAULT_TEXTS: StringListTexts = {
  itemsInList: (n) => plural(n, '1 item in the list', '{n} items in the list'),
  emptyList: 'No items in the list',
  previewMore: (n) => `and ${n} more`,
  add: 'Add',
  view: 'View',
  description: 'Search, add or remove items.',
  descriptionBulk:
    'Search, add or remove items. Paste a list into the search box to add several at once.',
  searchPlaceholder: 'Search or add an item…',
  clearSearch: 'Clear search',
  bulkAdd: 'Bulk add',
  bulkPlaceholder: 'One item per line',
  bulkHint: 'Separate items with line breaks, commas or semicolons.',
  bulkDetected: (n) => plural(n, '1 item detected', '{n} items detected'),
  bulkExisting: (n) => `${n} already in the list`,
  addCount: (n) => `Add ${n}`,
  back: 'Back',
  addValue: (value) => `Add «${value}»`,
  addMany: (n) => `Add ${n} items`,
  itemCount: (n) => plural(n, '1 item', '{n} items'),
  matchCount: (matches, total) =>
    matches === 1 ? `1 match of ${total}` : `${matches} matches of ${total}`,
  noMatches: 'No item matches the search.',
  inlineHint: 'Type to filter. Enter adds it if missing.',
  show: 'Show',
  newBadge: 'New',
  remove: 'Remove',
  undo: 'Undo',
  restoreRemoved: 'Restore removed',
  removedValue: (value) => `Removed «${value}»`,
  duplicate: (value) => `«${value}» is already in the list.`,
  allDuplicates: 'All items are already in the list.',
  added: (n) => plural(n, '1 item added', '{n} items added'),
  duplicatesIgnored: (n) => plural(n, '1 duplicate ignored', '{n} duplicates ignored'),
  invalidIgnored: (n) => `${n} invalid ignored`,
  addedCount: (n) => `${n} added`,
  removedCount: (n) => `${n} removed`,
  noChanges: 'No changes',
  reordered: 'Order changed',
  cancel: 'Cancel',
  apply: 'Apply',
  reorder: (value) => `Reorder «${value}»`,
  moved: (position, total) => `Moved to position ${position} of ${total}`,
};
