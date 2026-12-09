import { iamAddListItems, iamRemoveListItems } from './iam-list-items.function.js';

describe('iamAddListItems', () => {
  it('appends primitive items compared by value, in order', () => {
    expect(iamAddListItems(['a.b'], ['c.d', 'e.f'])).toEqual(['a.b', 'c.d', 'e.f']);
  });

  it('skips a primitive already in the list and one repeated inside the same request', () => {
    expect(iamAddListItems(['a.b'], ['a.b', 'c.d', 'c.d'])).toEqual(['a.b', 'c.d']);
  });

  it('does not mutate the list it receives', () => {
    const current = ['a.b'];

    iamAddListItems(current, ['c.d']);

    expect(current).toEqual(['a.b']);
  });

  it('deduplicates object items by a flat identity path and keeps the stored item', () => {
    const stored = { id: 1, label: 'stored' };

    const result = iamAddListItems(
      [stored],
      [
        { id: 1, label: 'incoming' },
        { id: 2, label: 'new' },
      ],
      'id',
    );

    expect(result).toEqual([stored, { id: 2, label: 'new' }]);
    expect(result[0]).toBe(stored);
  });

  it('deduplicates object items by a dotted identity path', () => {
    const result = iamAddListItems(
      [{ person: { id: 1 }, note: 'stored' }],
      [
        { person: { id: 1 }, note: 'incoming' },
        { person: { id: 2 }, note: 'new' },
      ],
      'person.id',
    );

    expect(result).toEqual([
      { person: { id: 1 }, note: 'stored' },
      { person: { id: 2 }, note: 'new' },
    ]);
  });

  it('deduplicates repeated identities inside one request, keeping the first', () => {
    const result = iamAddListItems(
      [],
      [
        { person: { id: 5 }, note: 'first' },
        { person: { id: 5 }, note: 'second' },
      ],
      'person.id',
    );

    expect(result).toEqual([{ person: { id: 5 }, note: 'first' }]);
  });

  it('compares an identity by value, so a number and its string are different identities', () => {
    expect(iamAddListItems([{ id: 1 }], [{ id: '1' }], 'id')).toHaveLength(2);
  });
});

describe('iamRemoveListItems', () => {
  it('removes primitive items by value and keeps the rest in order', () => {
    expect(iamRemoveListItems(['a.b', 'c.d', 'e.f'], ['c.d'])).toEqual(['a.b', 'e.f']);
  });

  it('changes nothing when the item is not in the list', () => {
    expect(iamRemoveListItems(['a.b'], ['x.y'])).toEqual(['a.b']);
  });

  it('removes object items by a flat identity path, whatever the other fields hold', () => {
    const result = iamRemoveListItems([{ id: 1 }, { id: 2 }], [{ id: 1, label: 'other' }], 'id');

    expect(result).toEqual([{ id: 2 }]);
  });

  it('removes object items by a dotted identity path', () => {
    const result = iamRemoveListItems(
      [{ person: { id: 1 } }, { person: { id: 2 } }],
      [{ person: { id: 2 } }],
      'person.id',
    );

    expect(result).toEqual([{ person: { id: 1 } }]);
  });

  it('does not mutate the list it receives', () => {
    const current = ['a.b', 'c.d'];

    iamRemoveListItems(current, ['a.b']);

    expect(current).toEqual(['a.b', 'c.d']);
  });
});
