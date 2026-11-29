import type { FilterTree } from '../types';
import { encodeFilterTree } from './filter-tree-codec';
import type { WorkingStateMetadataOptions } from './parse-working-state';
import {
  buildWorkingStateMetadata,
  isSearchDeferred,
  parseWorkingState,
} from './parse-working-state';

const PROTOTYPE_BASELINE = Object.getOwnPropertyNames(Object.prototype).sort();

function encodeRaw(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const COLUMNS = [
  { id: 'name', sortable: true, filterable: true },
  { id: 'code', filterable: true },
  {
    accessorKey: 'createdAt',
    sortable: true,
    filterable: true,
    customField: { definitionId: 'd1', type: 'date' as const },
  },
  { id: 'secret', sortable: true },
  { id: 'rowId', sortable: true },
];

function metadata(options: WorkingStateMetadataOptions = {}) {
  return buildWorkingStateMetadata(COLUMNS, { operators: { code: ['equals'] }, ...options });
}

function leaf(c: string, o: string, v: unknown): unknown {
  return { c, o, v };
}

describe('parseWorkingState', () => {
  describe('filter rejection classes', () => {
    const manyLeaves = Array.from({ length: 32 }, () => leaf('name', 'contains', 'x'));

    const rejected: Array<[string, string, WorkingStateMetadataOptions?]> = [
      ['invalid base64url', '!!!'],
      ['an oversized param', 'A'.repeat(2001)],
      ['valid base64url that is not JSON', 'bm90LWpzb24'],
      ['a group whose children are not an array', encodeRaw('{"and":"x"}')],
      ['an extra key on a group', encodeRaw('{"and":[],"extra":1}')],
      ['an empty group', encodeRaw('{"and":[]}')],
      [
        'a __proto__ key',
        encodeRaw('{"__proto__":{"polluted":true},"and":[{"c":"name","o":"contains","v":"x"}]}'),
      ],
      [
        'a constructor key',
        encodeRaw('{"and":[{"c":"name","o":"contains","v":"x","constructor":{}}]}'),
      ],
      [
        'a group that only has a __proto__ key',
        encodeRaw('{"__proto__":[{"c":"name","o":"contains","v":"x"}]}'),
      ],
      [
        'depth 3',
        encodeFilterTree({
          and: [{ and: [{ and: [{ c: 'name', o: 'contains', v: 'x' }] }] }],
        } as FilterTree),
        { maxDepth: 2, groupOperators: ['and', 'or'] },
      ],
      ['33 nodes', encodeRaw(JSON.stringify({ and: manyLeaves })), { maxDepth: 2 }],
      [
        'a string value of 257 characters',
        encodeRaw(JSON.stringify({ and: [leaf('name', 'contains', 'a'.repeat(257))] })),
      ],
      ['an empty string value', encodeRaw(JSON.stringify({ and: [leaf('name', 'contains', '')] }))],
      ['a non-string value', encodeRaw(JSON.stringify({ and: [leaf('name', 'contains', 123)] }))],
      [
        'a non-filterable column',
        encodeRaw(JSON.stringify({ and: [leaf('secret', 'contains', 'x')] })),
      ],
      [
        'an operator outside the column set',
        encodeRaw(JSON.stringify({ and: [leaf('code', 'contains', 'x')] })),
      ],
      [
        'an operator outside the vocabulary',
        encodeRaw(JSON.stringify({ and: [leaf('name', 'eq', 'x')] })),
      ],
      [
        'a leaf with a missing key',
        encodeRaw(JSON.stringify({ and: [{ c: 'name', o: 'contains' }] })),
      ],
      ['a leaf that is not an object', encodeRaw(JSON.stringify({ and: ['name'] }))],
      [
        'an or group under the default capability',
        encodeRaw(JSON.stringify({ or: [leaf('name', 'contains', 'x')] })),
      ],
      [
        'a subgroup under the default maxDepth',
        encodeRaw(JSON.stringify({ and: [{ and: [leaf('name', 'contains', 'x')] }] })),
      ],
    ];

    it.each(rejected)('rejects %s as a whole', (_label, filter, options) => {
      const result = parseWorkingState({ filter }, metadata(options));

      expect(result.filter).toBe('invalid');
      expect(result.issues).toContain('filter');
      expect(result.state.filter).toBeNull();
      expect(result.deferredFilterRaw).toBeUndefined();
      expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(PROTOTYPE_BASELINE);
      expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    });

    it('rejects a value that an injected per-type rule refuses', () => {
      const filter = encodeRaw(JSON.stringify({ and: [leaf('createdAt', 'equals', 'yesterday')] }));
      const rules = { date: (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) };

      expect(parseWorkingState({ filter }, metadata(), rules).filter).toBe('invalid');
      const ok = encodeRaw(JSON.stringify({ and: [leaf('createdAt', 'equals', '2026-01-02')] }));
      expect(parseWorkingState({ filter: ok }, metadata(), rules).filter).toBe('valid');
    });
  });

  describe('accepted input', () => {
    it('returns a valid flat and rebuilt from fresh literals', () => {
      const tree: FilterTree = {
        and: [
          { c: 'name', o: 'contains', v: 'acme' },
          { c: 'code', o: 'equals', v: 'A-1' },
        ],
      };
      const result = parseWorkingState({ filter: encodeFilterTree(tree) }, metadata());

      expect(result.filter).toBe('valid');
      expect(result.issues).toEqual([]);
      expect(result.state.filter).toEqual(tree);
    });

    it('does not hand back the parsed object graph', () => {
      const tree: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'acme' }] };
      const parsed = JSON.parse(JSON.stringify(tree)) as FilterTree;
      const spy = vi.spyOn(JSON, 'parse').mockReturnValue(parsed);

      const result = parseWorkingState({ filter: encodeFilterTree(tree) }, metadata());
      spy.mockRestore();

      expect(result.state.filter).toEqual(tree);
      expect(result.state.filter).not.toBe(parsed);
      const returned = result.state.filter as { and: unknown[] };
      expect(returned.and).not.toBe((parsed as { and: unknown[] }).and);
      expect(returned.and[0]).not.toBe((parsed as { and: unknown[] }).and[0]);
    });

    it('accepts or and subgroups when the table declares the capability', () => {
      const tree: FilterTree = {
        or: [{ c: 'name', o: 'contains', v: 'a' }, { and: [{ c: 'code', o: 'equals', v: 'b' }] }],
      };
      const result = parseWorkingState(
        { filter: encodeFilterTree(tree) },
        metadata({ groupOperators: ['and', 'or'], maxDepth: 2 }),
      );

      expect(result.filter).toBe('valid');
      expect(result.state.filter).toEqual(tree);
    });

    it('reports filter none when the param is absent', () => {
      const result = parseWorkingState({}, metadata());

      expect(result.filter).toBe('none');
      expect(result.issues).toEqual([]);
      expect(result.state).toEqual({ search: '', sort: null, page: 0, size: 10, filter: null });
    });

    it('accepts any non-empty string when no value rule is injected', () => {
      const filter = encodeRaw(JSON.stringify({ and: [leaf('createdAt', 'equals', 'yesterday')] }));

      expect(parseWorkingState({ filter }, metadata()).filter).toBe('valid');
    });

    it('accepts exactly 256 characters and 32 nodes', () => {
      const long = encodeRaw(JSON.stringify({ and: [leaf('name', 'contains', 'a'.repeat(256))] }));
      const leaves = Array.from({ length: 31 }, () => leaf('name', 'contains', 'x'));
      const full = encodeRaw(JSON.stringify({ and: leaves }));

      expect(parseWorkingState({ filter: long }, metadata()).filter).toBe('valid');
      expect(parseWorkingState({ filter: full }, metadata()).filter).toBe('valid');
    });
  });

  describe('scalars', () => {
    it.each([
      ['name', { id: 'name', desc: false }],
      ['-createdAt', { id: 'createdAt', desc: true }],
    ])('accepts sort %s', (sort, expected) => {
      const result = parseWorkingState({ sort }, metadata());

      expect(result.state.sort).toEqual(expected);
      expect(result.issues).toEqual([]);
    });

    it.each(['unknown', '-unknown', 'code', '--name', '+name', '-', ''])(
      'drops sort %j',
      (sort) => {
        const result = parseWorkingState({ sort }, metadata());

        expect(result.state.sort).toBeNull();
        expect(result.issues).toContain('sort');
      },
    );

    it('accepts a valid page', () => {
      const result = parseWorkingState({ page: '2' }, metadata());

      expect(result.state.page).toBe(2);
      expect(result.issues).toEqual([]);
    });

    it.each(['-1', '1.5', 'abc', '', '9007199254740993', ' 1'])('drops page %j', (page) => {
      const result = parseWorkingState({ page }, metadata());

      expect(result.state.page).toBe(0);
      expect(result.issues).toContain('page');
    });

    it('accepts the largest safe integer page', () => {
      const result = parseWorkingState({ page: String(Number.MAX_SAFE_INTEGER) }, metadata());

      expect(result.state.page).toBe(Number.MAX_SAFE_INTEGER);
    });

    it('accepts a size from the table options and drops the others', () => {
      expect(parseWorkingState({ size: '20' }, metadata()).state.size).toBe(20);

      const bad = parseWorkingState({ size: '7' }, metadata());
      expect(bad.state.size).toBe(10);
      expect(bad.issues).toContain('size');
    });

    it('uses the declared pageSizes and defaultPageSize', () => {
      const meta = metadata({ pageSizes: [25, 50], defaultPageSize: 25 });

      expect(parseWorkingState({}, meta).state.size).toBe(25);
      expect(parseWorkingState({ size: '50' }, meta).state.size).toBe(50);
      expect(parseWorkingState({ size: '10' }, meta).issues).toContain('size');
    });

    it('accepts search as any string, including empty', () => {
      expect(parseWorkingState({ search: ' a b%&' }, metadata()).state.search).toBe(' a b%&');
      expect(parseWorkingState({ search: '' }, metadata()).issues).toEqual([]);
    });

    it('reads view, ignores it and preserves it', () => {
      const result = parseWorkingState({ view: 'anything', search: 'x' }, metadata());

      expect(result.view).toBe('anything');
      expect(result.issues).toEqual([]);
      expect(result.state).toEqual({ search: 'x', sort: null, page: 0, size: 10, filter: null });
    });

    it('keeps valid scalars when the filter is discarded', () => {
      const filter = encodeRaw(
        JSON.stringify({ or: [leaf('name', 'contains', 'x'), leaf('secret', 'contains', 'y')] }),
      );
      const result = parseWorkingState(
        { filter, search: 'acme', sort: 'name' },
        metadata({ groupOperators: ['and', 'or'] }),
      );

      expect(result.filter).toBe('invalid');
      expect(result.state.filter).toBeNull();
      expect(result.state.search).toBe('acme');
      expect(result.state.sort).toEqual({ id: 'name', desc: false });
      expect(result.issues).toEqual(['filter']);
    });
  });

  describe('deferred column prefixes', () => {
    const prefixed = metadata({ deferredColumnPrefixes: ['customField.'] });

    it('defers a filter on an unknown prefixed column and keeps the raw param', () => {
      const filter = encodeRaw(JSON.stringify({ and: [leaf('customField.abc', 'contains', 'x')] }));
      const result = parseWorkingState({ filter, search: 'q' }, prefixed);

      expect(result.filter).toBe('deferred');
      expect(result.deferredFilterRaw).toBe(filter);
      expect(result.state.filter).toBeNull();
      expect(result.state.search).toBe('q');
      expect(result.issues).toEqual([]);
    });

    it('defers a mix of a static leaf and a prefixed leaf', () => {
      const filter = encodeRaw(
        JSON.stringify({
          and: [leaf('name', 'contains', 'x'), leaf('customField.abc', 'equals', 'y')],
        }),
      );

      expect(parseWorkingState({ filter }, prefixed).filter).toBe('deferred');
    });

    it('still invalidates on a bad operator elsewhere', () => {
      const filter = encodeRaw(
        JSON.stringify({
          and: [leaf('customField.abc', 'contains', 'x'), leaf('code', 'contains', 'y')],
        }),
      );
      const result = parseWorkingState({ filter }, prefixed);

      expect(result.filter).toBe('invalid');
      expect(result.deferredFilterRaw).toBeUndefined();
    });

    it('still invalidates on an extra key elsewhere', () => {
      const filter = encodeRaw(
        JSON.stringify({ and: [leaf('customField.abc', 'contains', 'x')], extra: 1 }),
      );

      expect(parseWorkingState({ filter }, prefixed).filter).toBe('invalid');
    });

    it('invalidates an unknown column without the prefix', () => {
      const filter = encodeRaw(JSON.stringify({ and: [leaf('other.abc', 'contains', 'x')] }));

      expect(parseWorkingState({ filter }, prefixed).filter).toBe('invalid');
    });

    it('invalidates a prefixed column when no prefix is declared', () => {
      const filter = encodeRaw(JSON.stringify({ and: [leaf('customField.abc', 'contains', 'x')] }));

      expect(parseWorkingState({ filter }, metadata()).filter).toBe('invalid');
    });
  });

  describe('buildWorkingStateMetadata', () => {
    it('derives filterable and sortable columns from the flags and the accessor key', () => {
      const meta = buildWorkingStateMetadata(COLUMNS, {});

      expect([...meta.filterable.keys()].sort()).toEqual(['code', 'createdAt', 'name']);
      expect([...meta.sortable].sort()).toEqual(['createdAt', 'name', 'rowId', 'secret']);
      expect(meta.groupOperators).toEqual(['and']);
      expect(meta.maxDepth).toBe(1);
      expect(meta.deferSearch).toBe(false);
    });
  });

  describe('isSearchDeferred', () => {
    it('is true only when the table declares deferSearch and the search has text', () => {
      const deferring = buildWorkingStateMetadata(COLUMNS, { deferSearch: true });
      const plain = buildWorkingStateMetadata(COLUMNS, {});

      expect(isSearchDeferred(deferring, 'acme')).toBe(true);
      expect(isSearchDeferred(deferring, '')).toBe(false);
      expect(isSearchDeferred(deferring, '   ')).toBe(false);
      expect(isSearchDeferred(plain, 'acme')).toBe(false);
    });
  });
});
