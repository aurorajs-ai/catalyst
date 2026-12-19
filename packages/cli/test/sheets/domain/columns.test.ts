import { expect } from 'chai';

import {
  applyMoves,
  columnMoves,
  columnWidth,
  PROPERTY_HEADERS,
} from '../../../src/sheets/domain/types.ts';

describe('column layout', () => {
  describe('columnMoves', () => {
    it('plans nothing for a sheet already in order', () => {
      expect(columnMoves(['name', 'type', 'nullable'], ['name', 'type', 'nullable'])).to.deep.equal([]);
    });

    it('moves a column left', () => {
      const current = ['type', 'name', 'nullable'];
      const moves = columnMoves(current, ['name', 'type', 'nullable']);
      expect(applyMoves(current, moves)).to.deep.equal(['name', 'type', 'nullable']);
    });

    it('moves a column right', () => {
      const current = ['description', 'name', 'type'];
      const moves = columnMoves(current, ['name', 'type', 'description']);
      expect(applyMoves(current, moves)).to.deep.equal(['name', 'type', 'description']);
    });

    // The four columns the push appends land at the far right; the order puts them
    // back beside the columns they qualify.
    it('brings appended columns back to their place', () => {
      const current = [
        'name', 'type', 'nullable', 'index', 'length', 'description',
        'readonly', 'unsigned', 'indexName',
      ];
      const desired = [
        'name', 'type', 'nullable', 'readonly', 'index', 'indexName',
        'length', 'unsigned', 'description',
      ];
      const moves = columnMoves(current, desired);
      expect(applyMoves(current, moves)).to.deep.equal(desired);
    });

    // A column the sheet added on its own has no place in the canonical order, so
    // it keeps its relative position at the end instead of being dropped.
    it('keeps unknown columns, after the known ones', () => {
      const current = ['notes', 'type', 'name'];
      const moves = columnMoves(current, ['name', 'type']);
      expect(applyMoves(current, moves)).to.deep.equal(['name', 'type', 'notes']);
    });

    it('reorders the real canonical list from a shuffled sheet', () => {
      const current = [...PROPERTY_HEADERS].reverse();
      const moves = columnMoves(current, [...PROPERTY_HEADERS]);
      expect(applyMoves(current, moves)).to.deep.equal([...PROPERTY_HEADERS]);
    });
  });

  describe('columnWidth', () => {
    it('gives description the widest column', () => {
      expect(columnWidth('description')).to.be.greaterThan(columnWidth('name'));
    });

    it('gives a boolean flag a narrow column', () => {
      expect(columnWidth('readonly')).to.be.lessThan(columnWidth('name'));
    });

    it('falls back to a default for an unknown column', () => {
      expect(columnWidth('notes')).to.be.greaterThan(0);
    });

    it('has a width for every canonical column', () => {
      for (const header of PROPERTY_HEADERS) {
        expect(columnWidth(header), `no width for "${header}"`).to.be.greaterThan(0);
      }
    });
  });
});
