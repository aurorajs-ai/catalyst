import { type WhereClause } from '@aurora';
import { matchedRuleNames, restrictItemIdFilterToExactMatch } from './rules-engine-decision.derive';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const ITEM_ID = '3f2b8c1e-9d4a-4e6b-8a7c-1d2e3f4a5b6c';

describe('matchedRuleNames', () => {
  it('lists the names of the matched rules in recorded order', () => {
    const rules = [
      { ruleName: 'R1', isMatched: true },
      { ruleName: 'R2', isMatched: false },
      { ruleName: 'R3', isMatched: true },
    ];

    expect(matchedRuleNames(rules)).toEqual(['R1', 'R3']);
  });

  it('is empty when no rule matched', () => {
    expect(matchedRuleNames([{ ruleName: 'R1', isMatched: false }])).toEqual([]);
  });

  it.each([undefined, null, {}, 'text', 3])('tolerates a non-array rules value (%s)', (value) => {
    expect(matchedRuleNames(value)).toEqual([]);
  });

  it('skips matched entries that carry no usable name', () => {
    expect(matchedRuleNames([{ isMatched: true }, { ruleName: 'R2', isMatched: true }])).toEqual([
      'R2',
    ]);
  });
});

describe('restrictItemIdFilterToExactMatch', () => {
  it.each([
    ['contains', { iLike: `%${ITEM_ID}%` }],
    ['startsWith', { iLike: `${ITEM_ID}%` }],
    ['endsWith', { iLike: `%${ITEM_ID}` }],
    ['equals', { eq: ITEM_ID }],
  ])('turns a %s leaf on itemId into equals on the id', (_operator, leaf) => {
    expect(restrictItemIdFilterToExactMatch({ itemId: leaf })).toEqual({ itemId: { eq: ITEM_ID } });
  });

  it('trims the value', () => {
    expect(restrictItemIdFilterToExactMatch({ itemId: { iLike: `% ${ITEM_ID} %` } })).toEqual({
      itemId: { eq: ITEM_ID },
    });
  });

  it('turns a value that is not a complete uuid into equals on the nil uuid', () => {
    expect(restrictItemIdFilterToExactMatch({ itemId: { iLike: '%3f2b8c1e%' } })).toEqual({
      itemId: { eq: NIL_UUID },
    });
  });

  it('rewrites the itemId leaf inside and/or groups and keeps the other leaves', () => {
    const where: WhereClause = {
      and: [
        { entityId: { in: ['e-1'] } },
        { or: [{ itemId: { iLike: '%abc%' } }, { rowId: { eq: 4 } }] },
      ],
    };

    expect(restrictItemIdFilterToExactMatch(where)).toEqual({
      and: [
        { entityId: { in: ['e-1'] } },
        { or: [{ itemId: { eq: NIL_UUID } }, { rowId: { eq: 4 } }] },
      ],
    });
  });

  it('leaves a where without itemId unchanged and tolerates undefined', () => {
    const where = { entityId: { in: ['e-1'] } };

    expect(restrictItemIdFilterToExactMatch(where)).toEqual(where);
    expect(restrictItemIdFilterToExactMatch(undefined)).toBeUndefined();
  });
});
