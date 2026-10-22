import type { Option } from '../components/types';
import {
  mergeOptionLabels,
  pickHighlightIndex,
  resolveSelectedRows,
  toggleSelectedId,
  unselectedMatching,
} from './multi-select-selection';

const A: Option = { value: 'a', label: 'A' };
const B: Option = { value: 'b', label: 'B' };
const C: Option = { value: 'c', label: 'C' };

describe('mergeOptionLabels', () => {
  it('learns labels from `selected`', () => {
    const memory = mergeOptionLabels(new Map(), [A], [], ['a']);

    expect(memory.get('a')).toEqual(A);
  });

  it('learns labels only from options whose id is in the value', () => {
    const memory = mergeOptionLabels(new Map(), [], [A, B], ['b']);

    expect([...memory.keys()]).toEqual(['b']);
  });

  it('keeps earlier entries when the new inputs no longer carry them', () => {
    const first = mergeOptionLabels(new Map(), [], [A, B], ['a']);
    const second = mergeOptionLabels(first, [], [B, C], ['a', 'c']);

    expect(second.get('a')).toEqual(A);
    expect(second.get('c')).toEqual(C);
  });

  it('does not mutate the previous memory', () => {
    const first = mergeOptionLabels(new Map(), [A], [], ['a']);
    mergeOptionLabels(first, [B], [], ['b']);

    expect([...first.keys()]).toEqual(['a']);
  });
});

describe('resolveSelectedRows', () => {
  it('returns one row per id, in value order', () => {
    const memory = new Map([
      ['a', A],
      ['b', B],
    ]);

    expect(resolveSelectedRows(['b', 'a'], memory)).toEqual([B, A]);
  });

  it('falls back to the raw id as label when no label is known', () => {
    expect(resolveSelectedRows(['missing'], new Map())).toEqual([
      { value: 'missing', label: 'missing' },
    ]);
  });
});

describe('toggleSelectedId', () => {
  it('appends an id that is not selected', () => {
    expect(toggleSelectedId(['a'], 'c')).toEqual(['a', 'c']);
  });

  it('removes only the given id and keeps the rest', () => {
    expect(toggleSelectedId(['a', 'c', 'z'], 'c')).toEqual(['a', 'z']);
  });
});

describe('unselectedMatching', () => {
  const options: Option[] = [
    A,
    { value: 'bravo', label: 'Bravo' },
    { value: 'ch', label: 'Charlie' },
  ];

  it('excludes the selected ids', () => {
    expect(unselectedMatching(options, ['a'], '').map((o) => o.value)).toEqual(['bravo', 'ch']);
  });

  it('filters by case-insensitive substring of the label', () => {
    expect(unselectedMatching(options, [], 'CHAR').map((o) => o.value)).toEqual(['ch']);
  });

  it('applies both: selected ids stay out even when they match the search', () => {
    expect(unselectedMatching(options, ['ch'], 'char')).toEqual([]);
  });

  it('keeps the extra fields of the options', () => {
    const grouped = [{ value: 'x', label: 'X', group: 'G' }];

    expect(unselectedMatching(grouped, [], '')[0].group).toBe('G');
  });
});

describe('pickHighlightIndex', () => {
  const row = (value: string, disabled = false) => ({ value, disabled });
  // Rendered order: the selected group first, then the main list.
  const rows = [row('sel1'), row('m0'), row('m1'), row('m2')];

  it('picks the first enabled row when the search is empty, selected group included', () => {
    expect(pickHighlightIndex(rows, ['sel1'], false)).toBe(0);
  });

  it('picks the first main-list row while searching', () => {
    expect(pickHighlightIndex(rows, ['sel1'], true)).toBe(1);
  });

  it('skips disabled rows', () => {
    expect(pickHighlightIndex([row('m0', true), row('m1')], [], false)).toBe(1);
  });

  it('never picks a selected row while searching, even when the main list is empty', () => {
    expect(pickHighlightIndex([row('sel1')], ['sel1'], true)).toBe(-1);
  });

  it('falls back to the first eligible row overall when the main list has no enabled row', () => {
    expect(pickHighlightIndex([row('sel1'), row('m0', true)], ['sel1'], false)).toBe(0);
  });

  it('takes the main-list row now at the given position', () => {
    expect(pickHighlightIndex(rows, ['sel1'], false, { list: 'main', index: 1 })).toBe(2);
  });

  it('searches forward from the position, then backward, for an enabled row', () => {
    const disabledTail = [row('sel1'), row('m0'), row('m1', true), row('m2', true)];

    expect(pickHighlightIndex(disabledTail, ['sel1'], false, { list: 'main', index: 2 })).toBe(1);
    expect(pickHighlightIndex(rows, ['sel1'], false, { list: 'main', index: 0 })).toBe(1);
  });

  it('clamps a position past the end of the main list', () => {
    expect(pickHighlightIndex(rows, ['sel1'], false, { list: 'main', index: 9 })).toBe(3);
  });

  it('targets the next selected row when the active row was in the selected group', () => {
    const both = [row('s0'), row('s1'), row('m0')];

    expect(pickHighlightIndex(both, ['s0', 's1'], false, { list: 'selected', index: 0 })).toBe(0);
    expect(pickHighlightIndex(both, ['s0', 's1'], false, { list: 'selected', index: 1 })).toBe(1);
  });

  it('searches backward in the selected group when the position is past its end', () => {
    const both = [row('s0'), row('s1'), row('m0')];

    expect(pickHighlightIndex(both, ['s0', 's1'], false, { list: 'selected', index: 5 })).toBe(1);
  });

  it('falls back to the start of the main list when the selected group has no eligible row', () => {
    const emptied = [row('m0'), row('m1')];

    expect(pickHighlightIndex(emptied, [], false, { list: 'selected', index: 0 })).toBe(0);
  });

  it('never targets a selected row while searching', () => {
    const both = [row('s0'), row('m0')];

    expect(pickHighlightIndex(both, ['s0'], true, { list: 'selected', index: 0 })).toBe(1);
  });
});
