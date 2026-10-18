import {
  type DraftItem,
  addEntries,
  bulkStats,
  canAdd,
  commitDraft,
  displayRows,
  filterRows,
  hasChanges,
  parseEntries,
  removeItem,
  restoreAllRemoved,
  restoreItem,
  sortAlphabetical,
  summarize,
  toDraft,
} from './string-list.logic';

const SEPARATORS = /[\n,;]+/;

const values = (items: readonly DraftItem[]): string[] => items.map((item) => item.value);

describe('string-list.logic', () => {
  describe('parseEntries', () => {
    it('splits by separators, trims, drops empties and in-input duplicates', () => {
      expect(parseEntries(' a, b ;\n\nc,, a ', SEPARATORS, true)).toEqual(['a', 'b', 'c']);
    });

    it('keeps a comma-separated text as one value when bulkAdd is false', () => {
      expect(parseEntries(' a,b ', SEPARATORS, false)).toEqual(['a,b']);
    });

    it('returns nothing for a blank text', () => {
      expect(parseEntries('  \n ', SEPARATORS, true)).toEqual([]);
      expect(parseEntries('   ', SEPARATORS, false)).toEqual([]);
    });
  });

  describe('addEntries', () => {
    const base = (): DraftItem[] => toDraft(['a', 'b']);

    it('appends new values at the end by default and marks them as added', () => {
      const outcome = addEntries(base(), ['z'], { insertPosition: 'end', alphabetical: false });

      expect(values(outcome.items)).toEqual(['a', 'b', 'z']);
      expect(outcome.items[2].status).toBe('added');
      expect(outcome.added).toEqual(['z']);
    });

    it('inserts at the start keeping the input order', () => {
      const outcome = addEntries(base(), ['x', 'y'], {
        insertPosition: 'start',
        alphabetical: false,
      });

      expect(values(outcome.items)).toEqual(['x', 'y', 'a', 'b']);
    });

    it('ignores existing values with an exact, case-sensitive match', () => {
      const outcome = addEntries(base(), ['a', 'A'], {
        insertPosition: 'end',
        alphabetical: false,
      });

      expect(values(outcome.items)).toEqual(['a', 'b', 'A']);
      expect(outcome.duplicates).toEqual(['a']);
      expect(outcome.added).toEqual(['A']);
    });

    it('restores a pending removal instead of duplicating it', () => {
      const items = removeItem(base(), 'a');
      const outcome = addEntries(items, ['a'], { insertPosition: 'end', alphabetical: false });

      expect(values(outcome.items)).toEqual(['a', 'b']);
      expect(outcome.items[0].status).toBe('kept');
      expect(outcome.restored).toEqual(['a']);
      expect(outcome.duplicates).toEqual([]);
    });

    it('rejects values the validator refuses and reports them', () => {
      const validator = (value: string) => (value === 'bad' ? 'not valid' : null);
      const outcome = addEntries(base(), ['bad', 'ok'], {
        insertPosition: 'end',
        alphabetical: false,
        validator,
      });

      expect(values(outcome.items)).toEqual(['a', 'b', 'ok']);
      expect(outcome.invalid).toEqual([{ value: 'bad', message: 'not valid' }]);
    });

    it('does not run the validator on duplicates', () => {
      const validator = vi.fn(() => 'nope');
      const outcome = addEntries(base(), ['a'], {
        insertPosition: 'end',
        alphabetical: false,
        validator,
      });

      expect(validator).not.toHaveBeenCalled();
      expect(outcome.duplicates).toEqual(['a']);
    });

    it('keeps the stored array sorted when alphabetical, ignoring insertPosition', () => {
      const outcome = addEntries(toDraft(['b', 'd']), ['c', 'a'], {
        insertPosition: 'start',
        alphabetical: true,
      });

      expect(values(outcome.items)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('gives the first entry of a batch the highest addedAt so it lists on top', () => {
      const outcome = addEntries(base(), ['x', 'y'], {
        insertPosition: 'end',
        alphabetical: false,
      });
      const [x, y] = outcome.items.slice(2);

      expect(x.addedAt).toBeGreaterThan(y.addedAt ?? 0);
    });
  });

  describe('sortAlphabetical', () => {
    it('sorts case-insensitively without mutating the input', () => {
      const input = ['b', 'A', 'c'];

      expect(sortAlphabetical(input)).toEqual(['A', 'b', 'c']);
      expect(input).toEqual(['b', 'A', 'c']);
    });

    it('treats accented letters as equal to their base letter (stable order)', () => {
      expect(sortAlphabetical(['b', 'á', 'a'])).toEqual(['á', 'a', 'b']);
    });
  });

  describe('removeItem / restoreItem / restoreAllRemoved', () => {
    it('marks a kept entry as removed', () => {
      const items = removeItem(toDraft(['a', 'b']), 'a');

      expect(items[0].status).toBe('removed');
    });

    it('drops an entry added in this session directly', () => {
      const added = addEntries(toDraft(['a']), ['z'], {
        insertPosition: 'end',
        alphabetical: false,
      });

      expect(values(removeItem(added.items, 'z'))).toEqual(['a']);
    });

    it('restores one or every pending removal', () => {
      const items = removeItem(removeItem(toDraft(['a', 'b', 'c']), 'a'), 'b');

      expect(restoreItem(items, 'a').map((item) => item.status)).toEqual([
        'kept',
        'removed',
        'kept',
      ]);
      expect(restoreAllRemoved(items).map((item) => item.status)).toEqual(['kept', 'kept', 'kept']);
    });
  });

  describe('commitDraft', () => {
    it('drops removed entries', () => {
      const items = removeItem(toDraft(['a', 'b', 'c']), 'b');

      expect(commitDraft(items, false)).toEqual(['a', 'c']);
    });

    it('sorts when alphabetical', () => {
      expect(commitDraft(toDraft(['c', 'a', 'b']), true)).toEqual(['a', 'b', 'c']);
    });
  });

  describe('displayRows', () => {
    const withAdded = () => {
      const first = addEntries(toDraft(['a', 'b', 'c']), ['x'], {
        insertPosition: 'end',
        alphabetical: false,
      });

      return addEntries(first.items, ['y'], { insertPosition: 'end', alphabetical: false }).items;
    };

    it('lists session-added entries first, most recent on top, by default', () => {
      expect(values(displayRows(withAdded(), { sortable: false, alphabetical: false }))).toEqual([
        'y',
        'x',
        'a',
        'b',
        'c',
      ]);
    });

    it('shows the stored order when sortable', () => {
      expect(values(displayRows(withAdded(), { sortable: true, alphabetical: false }))).toEqual([
        'a',
        'b',
        'c',
        'x',
        'y',
      ]);
    });

    it('shows the sorted stored order when alphabetical', () => {
      const items = addEntries(toDraft(['b', 'd']), ['c'], {
        insertPosition: 'end',
        alphabetical: true,
      }).items;

      expect(values(displayRows(items, { sortable: false, alphabetical: true }))).toEqual([
        'b',
        'c',
        'd',
      ]);
    });
  });

  describe('filterRows', () => {
    const items = toDraft(['Staging-1', 'prod', 'staging-2']);

    it('matches case-insensitively by substring', () => {
      expect(values(filterRows(items, 'STAGING'))).toEqual(['Staging-1', 'staging-2']);
    });

    it('returns every row for an empty query', () => {
      expect(filterRows(items, '  ')).toHaveLength(3);
    });
  });

  describe('summarize / hasChanges', () => {
    it('counts added and removed entries', () => {
      const added = addEntries(toDraft(['a', 'b']), ['x', 'y'], {
        insertPosition: 'end',
        alphabetical: false,
      });
      const items = removeItem(added.items, 'a');

      expect(summarize(items)).toEqual({ added: 2, removed: 1 });
    });

    it('reports no changes for an untouched draft', () => {
      expect(hasChanges(toDraft(['a', 'b']), ['a', 'b'], false)).toBe(false);
    });

    it('reports a change after a removal, an addition or a reorder', () => {
      const original = ['a', 'b'];

      expect(hasChanges(removeItem(toDraft(original), 'a'), original, false)).toBe(true);
      expect(
        hasChanges(
          addEntries(toDraft(original), ['z'], { insertPosition: 'end', alphabetical: false })
            .items,
          original,
          false,
        ),
      ).toBe(true);
      expect(hasChanges(toDraft(['b', 'a']), original, false)).toBe(true);
    });

    it('is back to no changes after undoing a removal', () => {
      const items = restoreItem(removeItem(toDraft(['a', 'b']), 'a'), 'a');

      expect(hasChanges(items, ['a', 'b'], false)).toBe(false);
    });

    it('does not flag an unsorted original as changed when alphabetical', () => {
      expect(hasChanges(toDraft(['b', 'a']), ['b', 'a'], true)).toBe(false);
    });
  });

  describe('canAdd / bulkStats', () => {
    const items = removeItem(toDraft(['a', 'b']), 'b');

    it('offers the add row for a new value or for a pending removal', () => {
      expect(canAdd(items, ['z'])).toBe(true);
      expect(canAdd(items, ['b'])).toBe(true);
    });

    it('hides the add row when the single value already exists or there is no text', () => {
      expect(canAdd(items, ['a'])).toBe(false);
      expect(canAdd(items, [])).toBe(false);
    });

    it('offers the add row for several values when at least one is new', () => {
      expect(canAdd(items, ['a', 'z'])).toBe(true);
    });

    it('offers the add row for several values when one is pending removal', () => {
      expect(canAdd(items, ['a', 'b'])).toBe(true);
    });

    it('hides the add row when every one of several values already exists', () => {
      expect(canAdd(toDraft(['a', 'b', 'c']), ['a', 'b'])).toBe(false);
    });

    it('counts detected, already listed and new values', () => {
      expect(bulkStats(items, ['a', 'b', 'z'])).toEqual({ total: 3, existing: 1, fresh: 2 });
    });
  });
});
