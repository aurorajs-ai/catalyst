import type { FilterTree } from '../types';
import { encodeFilterTree } from './filter-tree-codec';
import type {
  ValueRules,
  WorkingStateColumn,
  WorkingStateMetadataOptions,
} from './parse-working-state';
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

const COLUMNS: WorkingStateColumn[] = [
  { id: 'name', sortable: true, filterable: true, filter: { type: 'text' } },
  { id: 'code', filterable: true, filter: { type: 'text' } },
  {
    accessorKey: 'createdAt',
    sortable: true,
    filterable: true,
    filter: { type: 'text' },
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
      ['33 nodes', encodeRaw(JSON.stringify({ and: manyLeaves }))],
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
        'an or group when the table declares only and',
        encodeRaw(JSON.stringify({ or: [leaf('name', 'contains', 'x')] })),
        { groupOperators: ['and'] },
      ],
      [
        'a subgroup when the table declares maxDepth 1',
        encodeRaw(JSON.stringify({ and: [{ and: [leaf('name', 'contains', 'x')] }] })),
        { maxDepth: 1 },
      ],
      [
        'a third group level under the defaults',
        encodeRaw(JSON.stringify({ and: [{ or: [{ and: [leaf('name', 'contains', 'x')] }] }] })),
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

    it('accepts or and one level of subgroups by default', () => {
      const tree: FilterTree = {
        or: [{ c: 'name', o: 'contains', v: 'a' }, { and: [{ c: 'code', o: 'equals', v: 'b' }] }],
      };
      const result = parseWorkingState({ filter: encodeFilterTree(tree) }, metadata());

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
      const result = parseWorkingState({ filter, search: 'acme', sort: 'name' }, metadata());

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
      expect(meta.groupOperators).toEqual(['and', 'or']);
      expect(meta.maxDepth).toBe(2);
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

  describe('typed columns', () => {
    const UUID_A = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
    const UUID_B = '9b2f7a14-6c1d-4e7a-8f10-5d4c3b2a1f00';
    const UUID_C = '11111111-2222-4333-8444-555555555555';

    const TYPED: WorkingStateColumn[] = [
      { id: 'title', filterable: true, filter: { type: 'text' } },
      { id: 'amount', filterable: true, filter: { type: 'number' } },
      { id: 'due', filterable: true, filter: { type: 'date' } },
      { id: 'when', filterable: true, filter: { type: 'dateTime' } },
      { id: 'flag', filterable: true, filter: { type: 'boolean' } },
      {
        id: 'status',
        filterable: true,
        filter: { type: 'enum', options: ['open', 'paid'], i18nPrefix: 'a.b.Status' },
      },
      {
        id: 'tags',
        filterable: true,
        filter: { type: 'enumArray', options: ['a', 'b'], i18nPrefix: 'a.b.Tags' },
      },
      { id: 'labels', filterable: true, filter: { type: 'textArray' } },
      { id: 'recordId', filterable: true, filter: { type: 'id' } },
      {
        id: 'legalEntity.name',
        filterable: true,
        filter: { type: 'relation', field: 'legalEntityId' },
      },
      {
        id: 'customField.d1',
        filterable: true,
        filter: { type: 'text' },
        customField: { definitionId: 'd1', type: 'number' as const },
      },
    ];

    function typed(options: WorkingStateMetadataOptions = {}) {
      return buildWorkingStateMetadata(TYPED, options);
    }

    function parseTree(tree: unknown, meta = typed(), rules: ValueRules = {}) {
      return parseWorkingState({ filter: encodeRaw(JSON.stringify(tree)) }, meta, rules);
    }

    function parseLeaf(c: string, o: string, v: unknown, meta = typed(), rules: ValueRules = {}) {
      return parseTree({ and: [leaf(c, o, v)] }, meta, rules);
    }

    describe('value shape by operator', () => {
      const tooLong = 'a'.repeat(257);
      const rejected: Array<[string, string, string, unknown]> = [
        ['between with a plain string', 'amount', 'between', '10'],
        ['between with three elements', 'amount', 'between', ['1', '2', '3']],
        ['between with one element', 'amount', 'between', ['1']],
        ['between with both bounds empty', 'amount', 'between', ['', '']],
        ['between with a non-string bound', 'amount', 'between', [1, 2]],
        ['between with a bound over 256 chars', 'title', 'between', ['1', tooLong]],
        ['in with a plain string', 'status', 'in', 'open'],
        ['in with an empty array', 'status', 'in', []],
        ['in with an empty element', 'status', 'in', ['open', '']],
        ['in with a non-string element', 'status', 'in', [1]],
        ['notIn with an element over 256 chars', 'status', 'notIn', [tooLong]],
        ['overlap with a plain string', 'tags', 'overlap', 'a'],
        ['overlap with an empty array', 'tags', 'overlap', []],
        ['contains with an array', 'title', 'contains', ['a']],
        ['equals with an array', 'amount', 'equals', ['1']],
      ];

      it.each(rejected)('rejects %s as a whole', (_label, column, operator, value) => {
        const result = parseLeaf(column, operator, value);

        expect(result.filter).toBe('invalid');
        expect(result.issues).toEqual(['filter']);
        expect(result.state.filter).toBeNull();
      });

      it('accepts a range with one open bound and keeps the empty string', () => {
        const tree: FilterTree = {
          and: [
            { c: 'amount', o: 'between', v: ['10', ''] },
            { c: 'amount', o: 'between', v: ['', '20'] },
          ],
        };
        const result = parseTree(tree);

        expect(result.filter).toBe('valid');
        expect(result.state.filter).toEqual(tree);
      });

      it('accepts list leaves', () => {
        const result = parseLeaf('status', 'in', ['open', 'paid']);

        expect(result.filter).toBe('valid');
        expect(result.state.filter).toEqual({
          and: [{ c: 'status', o: 'in', v: ['open', 'paid'] }],
        });
      });
    });

    describe('built-in value rules', () => {
      const bad: Array<[string, string, string, unknown]> = [
        ['a number in scientific notation', 'amount', 'equals', '1e3'],
        ['a non-numeric number', 'amount', 'equals', 'abc'],
        ['a number bound', 'amount', 'between', ['1', 'abc']],
        ['a non-ISO date', 'due', 'between', ['26-01-01', '']],
        ['a date without zero padding', 'due', 'between', ['2026-1-1', '']],
        ['a date that is not a calendar day', 'due', 'between', ['2026-02-30', '']],
        ['an instant without Z', 'when', 'between', ['2026-01-01T10:00:00', '']],
        ['a day where an instant is required', 'when', 'between', ['2026-01-01', '']],
        ['an impossible instant', 'when', 'between', ['2026-02-30T10:00:00Z', '']],
        ['a boolean that is not true/false', 'flag', 'equals', 'yes'],
        ['an enum value outside the options', 'status', 'in', ['open', 'bogus']],
        ['an enumArray value outside the options', 'tags', 'overlap', ['a', 'bogus']],
        ['a relation id that is not a uuid', 'legalEntity.name', 'in', ['not-a-uuid']],
        ['an id that is not a uuid', 'recordId', 'equals', 'not-a-uuid'],
        ['an id with a partial match operator', 'recordId', 'contains', UUID_A],
      ];

      it.each(bad)('rejects %s', (_label, column, operator, value) => {
        expect(parseLeaf(column, operator, value).filter).toBe('invalid');
      });

      const good: Array<[string, string, string, unknown]> = [
        ['an integer', 'amount', 'equals', '10'],
        ['a negative decimal', 'amount', 'equals', '-12.5'],
        ['a date range', 'due', 'between', ['2026-02-28', '2026-03-01']],
        ['a leap day', 'due', 'between', ['2028-02-29', '']],
        ['an instant', 'when', 'between', ['2026-01-01T10:00:00Z', '']],
        ['an instant with milliseconds', 'when', 'between', ['', '2026-01-01T10:00:00.123Z']],
        ['true', 'flag', 'equals', 'true'],
        ['false', 'flag', 'equals', 'false'],
        ['declared enum options', 'status', 'notIn', ['open', 'paid']],
        ['declared enumArray options', 'tags', 'overlap', ['b']],
        ['a uuid id', 'recordId', 'equals', UUID_A],
        ['any text', 'title', 'contains', 'anything at all'],
        ['any textArray element', 'labels', 'contains', 'urgent!'],
      ];

      it.each(good)('accepts %s', (_label, column, operator, value) => {
        const result = parseLeaf(column, operator, value);

        expect(result.filter).toBe('valid');
        expect(result.issues).toEqual([]);
      });

      it('still runs an injected rule after the built-in one, keyed by the filter type', () => {
        const rules: ValueRules = { number: (value: string) => value !== '5' };

        expect(parseLeaf('amount', 'equals', '5', typed(), rules).filter).toBe('invalid');
        expect(parseLeaf('amount', 'equals', '6', typed(), rules).filter).toBe('valid');
        // The built-in rule still applies when the injected one would accept.
        expect(parseLeaf('amount', 'equals', 'abc', typed(), { number: () => true }).filter).toBe(
          'invalid',
        );
      });

      it('applies the injected rule to each non-empty bound only', () => {
        const seen: string[] = [];
        const rules: ValueRules = {
          date: (value: string) => {
            seen.push(value);
            return true;
          },
        };

        parseLeaf('due', 'between', ['2026-01-01', ''], typed(), rules);

        expect(seen).toEqual(['2026-01-01']);
      });

      it('keys the injected rule by the custom-field type for a custom-field column', () => {
        const rules: ValueRules = { number: (value: string) => value === '1', text: () => false };

        expect(parseLeaf('customField.d1', 'equals', '1', typed(), rules).filter).toBe('valid');
        expect(parseLeaf('customField.d1', 'equals', '2', typed(), rules).filter).toBe('invalid');
      });

      it('gives a custom-field column no built-in rule', () => {
        // `d1` is a number custom field, yet a non-numeric value is the caller's business.
        expect(parseLeaf('customField.d1', 'equals', 'abc').filter).toBe('valid');
      });
    });

    describe('operators by filter type', () => {
      const rejected: Array<[string, string, string, unknown]> = [
        ['text greaterThan', 'title', 'greaterThan', 'a'],
        ['text lessThan', 'title', 'lessThan', 'a'],
        ['number contains', 'amount', 'contains', '1'],
        ['number greaterThan', 'amount', 'greaterThan', '1'],
        ['date contains', 'due', 'contains', '2026-01-01'],
        ['date equals', 'due', 'equals', '2026-01-01'],
        ['boolean contains', 'flag', 'contains', 'true'],
        ['relation contains (free text)', 'legalEntity.name', 'contains', 'acme'],
        ['enum overlap', 'status', 'overlap', ['open']],
        ['enumArray in', 'tags', 'in', ['a']],
        ['textArray equals', 'labels', 'equals', 'a'],
      ];

      it.each(rejected)('rejects %s', (_label, column, operator, value) => {
        expect(parseLeaf(column, operator, value).filter).toBe('invalid');
      });

      it('accepts the text operators on a text column and equals on a number', () => {
        const tree: FilterTree = {
          and: [
            { c: 'title', o: 'contains', v: 'a' },
            { c: 'title', o: 'equals', v: 'a' },
            { c: 'title', o: 'startsWith', v: 'a' },
            { c: 'title', o: 'endsWith', v: 'a' },
            { c: 'amount', o: 'equals', v: '15' },
          ],
        };

        expect(parseTree(tree).state.filter).toEqual(tree);
      });

      it('lets a custom-field column keep the six pre-change operators', () => {
        expect(parseLeaf('customField.d1', 'greaterThan', '5').filter).toBe('valid');
        expect(parseLeaf('customField.d1', 'between', ['1', '2']).filter).toBe('invalid');
      });

      it('lets the per-column operators option override the filter type set', () => {
        const meta = typed({ operators: { title: ['equals'] } });

        expect(parseLeaf('title', 'contains', 'a', meta).filter).toBe('invalid');
        expect(parseLeaf('title', 'equals', 'a', meta).filter).toBe('valid');
      });
    });

    describe('relation leaves', () => {
      it('defers a valid relation leaf and reports its ids by column', () => {
        const result = parseLeaf('legalEntity.name', 'in', [UUID_A, UUID_B]);

        expect(result.filter).toBe('deferred');
        expect(result.state.filter).toBeNull();
        expect(result.pendingRelationIds).toEqual(
          new Map([['legalEntity.name', [UUID_A, UUID_B]]]),
        );
        expect(result.deferredFilterRaw).toBeDefined();
        expect(result.issues).toEqual([]);
      });

      it('merges the ids of several leaves of one column without duplicates', () => {
        const result = parseTree({
          or: [
            leaf('legalEntity.name', 'in', [UUID_A, UUID_B]),
            { and: [leaf('legalEntity.name', 'notIn', [UUID_B, UUID_C])] },
          ],
        });

        expect(result.filter).toBe('deferred');
        expect(result.pendingRelationIds?.get('legalEntity.name')).toEqual([
          UUID_A,
          UUID_B,
          UUID_C,
        ]);
      });

      it('is valid and not deferred when every id is known to exist', () => {
        const meta = typed({ relationIds: new Set([UUID_A, UUID_B, UUID_C]) });
        const result = parseLeaf('legalEntity.name', 'in', [UUID_A, UUID_B], meta);

        expect(result.filter).toBe('valid');
        expect(result.pendingRelationIds).toBeUndefined();
        expect(result.state.filter).toEqual({
          and: [{ c: 'legalEntity.name', o: 'in', v: [UUID_A, UUID_B] }],
        });
      });

      it('discards the whole filter when one id is not known to exist', () => {
        const meta = typed({ relationIds: new Set([UUID_A]) });
        const result = parseTree(
          {
            or: [
              leaf('title', 'contains', 'x'),
              leaf('legalEntity.name', 'notIn', [UUID_A, UUID_B]),
            ],
          },
          meta,
        );

        expect(result.filter).toBe('invalid');
        expect(result.issues).toEqual(['filter']);
        expect(result.state.filter).toBeNull();
      });

      it('discards immediately, without pending ids, when another leaf is invalid', () => {
        const result = parseTree({
          and: [leaf('legalEntity.name', 'in', [UUID_A]), leaf('title', 'greaterThan', 'x')],
        });

        expect(result.filter).toBe('invalid');
        expect(result.pendingRelationIds).toBeUndefined();
      });

      it('reports no pending ids when the filter holds no relation leaf', () => {
        const result = parseLeaf('title', 'contains', 'x');

        expect(result.filter).toBe('valid');
        expect(result.pendingRelationIds).toBeUndefined();
      });

      it('keeps deferring on a custom-field prefix and reports the relation ids too', () => {
        const meta = typed({ deferredColumnPrefixes: ['customField.late.'] });
        const result = parseTree(
          {
            and: [
              leaf('customField.late.x', 'contains', 'a'),
              leaf('legalEntity.name', 'in', [UUID_A]),
            ],
          },
          meta,
        );

        expect(result.filter).toBe('deferred');
        expect(result.pendingRelationIds).toEqual(new Map([['legalEntity.name', [UUID_A]]]));
      });
    });

    describe('T-461 compatibility', () => {
      it('still accepts a string-valued leaf on a text column', () => {
        const tree: FilterTree = { and: [{ c: 'title', o: 'contains', v: 'acme' }] };

        expect(parseTree(tree).state.filter).toEqual(tree);
      });
    });
  });
});
