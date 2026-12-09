import type { FilterTree, TableWorkingState } from '../types';
import { decodeFilterParam } from './filter-tree-codec';
import { serializeWorkingState } from './serialize-working-state';

const DEFAULTS = { defaultPageSize: 10 };

const DEFAULT_STATE: TableWorkingState = {
  search: '',
  sort: null,
  page: 0,
  size: 10,
  filter: null,
};

describe('serializeWorkingState', () => {
  it('omits every param that equals its default', () => {
    expect(serializeWorkingState(DEFAULT_STATE, DEFAULTS)).toEqual({});
  });

  it('writes readable params for a non-default state', () => {
    const state: TableWorkingState = {
      ...DEFAULT_STATE,
      search: 'acme',
      sort: { id: 'createdAt', desc: true },
      page: 2,
      size: 25,
    };

    expect(serializeWorkingState(state, DEFAULTS)).toEqual({
      search: 'acme',
      sort: '-createdAt',
      page: '2',
      size: '25',
    });
  });

  it('writes an ascending sort without a prefix', () => {
    const state: TableWorkingState = { ...DEFAULT_STATE, sort: { id: 'name', desc: false } };

    expect(serializeWorkingState(state, DEFAULTS).sort).toBe('name');
  });

  it('compares the size with the table default, not with a constant', () => {
    const state: TableWorkingState = { ...DEFAULT_STATE, size: 25 };

    expect(serializeWorkingState(state, { defaultPageSize: 25 }).size).toBeUndefined();
    expect(serializeWorkingState(state, DEFAULTS).size).toBe('25');
  });

  it('round-trips a tree with a between leaf, a list leaf and an or subgroup', () => {
    const filter: FilterTree = {
      and: [
        { c: 'amount', o: 'between', v: ['', '20'] },
        { c: 'status', o: 'notIn', v: ['open'] },
        {
          or: [
            { c: 'name', o: 'contains', v: 'a' },
            { c: 'code', o: 'equals', v: 'b' },
          ],
        },
      ],
    };
    const params = serializeWorkingState({ ...DEFAULT_STATE, filter }, DEFAULTS);

    expect(decodeFilterParam(params.filter ?? '')).toEqual({ ok: true, json: filter });
  });

  it('encodes a non-null filter so that the codec reads it back', () => {
    const filter: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'acme' }] };
    const params = serializeWorkingState({ ...DEFAULT_STATE, filter }, DEFAULTS);

    expect(params.filter).toBeDefined();
    expect(decodeFilterParam(params.filter ?? '')).toEqual({ ok: true, json: filter });
  });
});
