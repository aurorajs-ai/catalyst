import type { TableId } from './types';
import { DEFAULT_PAGE_SIZE_OPTIONS, FILTER_OPERATORS } from './types';

describe('data-table shared constants', () => {
  it('declares the single filter operator vocabulary', () => {
    expect([...FILTER_OPERATORS]).toEqual([
      'contains',
      'equals',
      'startsWith',
      'endsWith',
      'greaterThan',
      'lessThan',
    ]);
  });

  it('declares the default page size options', () => {
    expect([...DEFAULT_PAGE_SIZE_OPTIONS]).toEqual([5, 10, 20, 10000]);
  });
});

describe('TableId', () => {
  it('accepts three and four segment ids and rejects fewer', () => {
    const list: TableId = 'iam.tag.list';
    const viewer: TableId = 'reporting.report.viewer.abc';
    // @ts-expect-error two segments are not a table id
    const twoSegments: TableId = 'iam.tag';
    // @ts-expect-error one segment is not a table id
    const oneSegment: TableId = 'list';

    expect([list, viewer, twoSegments, oneSegment]).toHaveLength(4);
  });
});
