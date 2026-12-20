import { expect } from 'chai';

import type { Property, PropertyType } from '../../../src/generator/domain/model.ts';

import {
  applyAutoExpand,
  getDefaultSpan,
  resolveFieldSpan,
} from '../../../src/generator/domain/property-width.ts';

function makeProperty(
  type: PropertyType,
  overrides: Partial<Property> = {},
): Property {
  return { name: 'test', type, ...overrides };
}

describe('property-width', () => {
  describe('getDefaultSpan', () => {
    it('returns 3 for boolean', () => {
      expect(getDefaultSpan(makeProperty('boolean'))).to.equal(3);
    });

    it('returns 3 for date / dateTime (date group)', () => {
      expect(getDefaultSpan(makeProperty('date'))).to.equal(3);
      expect(getDefaultSpan(makeProperty('dateTime'))).to.equal(3);
    });

    it('returns 4 for timestamp (re-modeled to numeric group)', () => {
      expect(getDefaultSpan(makeProperty('timestamp'))).to.equal(4);
    });

    it('returns 3 for enum with ≤5 options', () => {
      const p = makeProperty('enum', { enumOptions: ['A', 'B', 'C'] });
      expect(getDefaultSpan(p)).to.equal(3);
    });

    it('returns 4 for enum with >5 options', () => {
      const p = makeProperty('enum', {
        enumOptions: ['A', 'B', 'C', 'D', 'E', 'F'],
      });
      expect(getDefaultSpan(p)).to.equal(4);
    });

    it('returns 4 for numeric scalars (int / smallint / bigint / decimal / float)', () => {
      const numericTypes: PropertyType[] = [
        'int',
        'smallint',
        'bigint',
        'decimal',
        'float',
      ];
      for (const type of numericTypes) {
        expect(getDefaultSpan(makeProperty(type))).to.equal(4);
      }
    });

    it('returns 4 for id with select widget (FK select)', () => {
      const p = makeProperty('id', {
        widget: { property: {} as Property, type: 'select' },
      });
      expect(getDefaultSpan(p)).to.equal(4);
    });

    it('returns 6 for id with async-search-select widget', () => {
      const p = makeProperty('id', {
        widget: { property: {} as Property, type: 'async-search-select' },
      });
      expect(getDefaultSpan(p)).to.equal(6);
    });

    it('returns 12 for id with grid-select-element widget', () => {
      const p = makeProperty('id', {
        widget: { property: {} as Property, type: 'grid-select-element' },
      });
      expect(getDefaultSpan(p)).to.equal(12);
    });

    it('returns 6 for password', () => {
      expect(getDefaultSpan(makeProperty('password'))).to.equal(6);
    });

    it('returns 12 for text', () => {
      expect(getDefaultSpan(makeProperty('text'))).to.equal(12);
    });

    it('returns 4 for varchar with maxLength ≤ 30', () => {
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 30 }))).to.equal(4);
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 1 }))).to.equal(4);
    });

    it('returns 6 for varchar with maxLength 31–80', () => {
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 31 }))).to.equal(6);
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 64 }))).to.equal(6);
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 80 }))).to.equal(6);
    });

    it('returns 12 for varchar with maxLength > 80', () => {
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 81 }))).to.equal(12);
      expect(getDefaultSpan(makeProperty('varchar', { maxLength: 254 }))).to.equal(12);
    });

    it('returns 12 for varchar without maxLength', () => {
      expect(getDefaultSpan(makeProperty('varchar'))).to.equal(12);
    });

    it('honors widget overrides ahead of the type default', () => {
      const p = makeProperty('boolean', {
        widget: { property: {} as Property, type: 'grid-select-element' },
      });
      expect(getDefaultSpan(p)).to.equal(12);
    });
  });

  describe('resolveFieldSpan', () => {
    it('returns the explicit widget.span when in range', () => {
      const p = makeProperty('boolean', {
        widget: { property: {} as Property, span: 8, type: 'select' },
      });
      expect(resolveFieldSpan(p)).to.equal(8);
    });

    it('falls back to default when no widget is declared', () => {
      expect(resolveFieldSpan(makeProperty('boolean'))).to.equal(3);
    });

    it('falls back to default when widget exists without span', () => {
      const p = makeProperty('boolean', {
        widget: { property: {} as Property, type: 'select' },
      });
      expect(resolveFieldSpan(p)).to.equal(4);
    });

    it('clamps out-of-range explicit span (above 12)', () => {
      const p = makeProperty('boolean', {
        widget: { property: {} as Property, span: 99, type: 'select' },
      });
      expect(resolveFieldSpan(p)).to.equal(12);
    });

    it('clamps out-of-range explicit span (below 1)', () => {
      const p = makeProperty('boolean', {
        widget: { property: {} as Property, span: 0, type: 'select' },
      });
      expect(resolveFieldSpan(p)).to.equal(1);
    });
  });

  describe('applyAutoExpand', () => {
    it('returns empty array for empty input', () => {
      expect(applyAutoExpand([])).to.deep.equal([]);
    });

    it('expands a single field with span < 12 to 12', () => {
      expect(applyAutoExpand([4])).to.deep.equal([12]);
      expect(applyAutoExpand([6])).to.deep.equal([12]);
    });

    it('leaves a single field with span 12 unchanged', () => {
      expect(applyAutoExpand([12])).to.deep.equal([12]);
    });

    it('expands the second of [4, 4] to fill the row', () => {
      expect(applyAutoExpand([4, 4])).to.deep.equal([4, 8]);
    });

    it('leaves [6, 6] unchanged (already complete)', () => {
      expect(applyAutoExpand([6, 6])).to.deep.equal([6, 6]);
    });

    it('expands the last of [6, 6, 4] (wrap then fill) to 12', () => {
      expect(applyAutoExpand([6, 6, 4])).to.deep.equal([6, 6, 12]);
    });

    it('leaves [6, 6, 12] unchanged', () => {
      expect(applyAutoExpand([6, 6, 12])).to.deep.equal([6, 6, 12]);
    });

    it('leaves [4, 4, 4] unchanged (sums to 12)', () => {
      expect(applyAutoExpand([4, 4, 4])).to.deep.equal([4, 4, 4]);
    });

    it('leaves [6, 6, 6, 6] unchanged (two full rows)', () => {
      expect(applyAutoExpand([6, 6, 6, 6])).to.deep.equal([6, 6, 6, 6]);
    });

    it('expands the last of [3, 3, 3] to fill the row', () => {
      expect(applyAutoExpand([3, 3, 3])).to.deep.equal([3, 3, 6]);
    });

    it('expands the last of [4, 4, 4, 4] (one full row + 4 alone) to 12', () => {
      expect(applyAutoExpand([4, 4, 4, 4])).to.deep.equal([4, 4, 4, 12]);
    });

    it('handles a wrap mid-list followed by a partial row', () => {
      // [6, 6] = full row, then [3] leaves an incomplete row → expand to 12
      expect(applyAutoExpand([6, 6, 3])).to.deep.equal([6, 6, 12]);
    });

    it('handles a field that overflows the current row', () => {
      // [8, 6] → 8 placed (acc=8), 6 doesn't fit (8+6=14>12), wraps to new row,
      // then 6 alone in its row → expanded to 12
      expect(applyAutoExpand([8, 6])).to.deep.equal([8, 12]);
    });
  });
});
