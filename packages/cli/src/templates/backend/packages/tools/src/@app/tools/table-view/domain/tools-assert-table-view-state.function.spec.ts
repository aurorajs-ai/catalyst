import { BadRequestException } from '@nestjs/common';
import { toolsAssertTableViewState } from './tools-assert-table-view-state.function.js';

const COLUMNS = {
  columnPinning: { left: ['name'], right: [] },
  columnVisibility: { name: true, createdAt: false },
  columnOrder: ['name', 'createdAt'],
};

describe('toolsAssertTableViewState', () => {
  it.each([
    ['an empty state', {}],
    ['a filter only', { filter: 'eyJhIjoxfQ' }],
    ['a sort only', { sort: '-createdAt' }],
    ['columns only', { columns: COLUMNS }],
    ['filter, sort and columns', { filter: 'eyJhIjoxfQ', sort: 'name', columns: COLUMNS }],
    ['columns with only some keys', { columns: { columnOrder: ['a'] } }],
    ['a filter of exactly 2000 characters', { filter: 'a'.repeat(2000) }],
    ['a sort of exactly 255 characters', { sort: 'a'.repeat(255) }],
  ])('accepts %s', (_label, state) => {
    expect(() => toolsAssertTableViewState(state)).not.toThrow();
  });

  it.each([
    ['search', { search: 'abc' }],
    ['page', { page: 2 }],
    ['size', { size: 25 }],
    ['an unknown key', { filter: 'a', extra: true }],
    ['a state that is null', null],
    ['a state that is an array', []],
    ['a state that is a string', 'filter'],
    ['a filter that is not a string', { filter: 3 }],
    ['a sort that is not a string', { sort: ['name'] }],
    ['a filter longer than 2000 characters', { filter: 'a'.repeat(2001) }],
    ['a sort longer than 255 characters', { sort: 'a'.repeat(256) }],
    ['columns that is not an object', { columns: 'name' }],
    ['columns with an unknown key', { columns: { columnSizing: {} } }],
    ['a columnOrder that is not a string list', { columns: { columnOrder: [1, 2] } }],
    ['a columnVisibility with a non boolean value', { columns: { columnVisibility: { a: 1 } } }],
    ['a columnPinning with an unknown side', { columns: { columnPinning: { top: ['a'] } } }],
    [
      'a columnPinning side that is not a string list',
      { columns: { columnPinning: { left: 'a' } } },
    ],
    [
      'a serialized state over 16 KB',
      { columns: { columnOrder: Array.from({ length: 2000 }, (_, i) => `column-number-${i}`) } },
    ],
  ])('rejects %s with a 400 carrying the translation key', (_label, state) => {
    expect.assertions(2);

    try {
      toolsAssertTableViewState(state);
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        translation: 'tools.error.tableViewInvalidState',
      });
    }
  });
});
