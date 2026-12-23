import {
  toolsCompareAgentValues,
  type ToolsAgentValueComparators,
} from './tools-compare-agent-values.function.js';

type Fields = ToolsAgentValueComparators['fields'];

const compare = (
  expected: unknown,
  actual: unknown,
  fields: Fields,
  listKeys: Record<string, string[]> = {},
) => toolsCompareAgentValues({ expected, actual, comparators: { fields, listKeys } });

/** Whether the single leaf `value` is equal under the comparator. */
const isEqual = (comparator: Fields[string], expected: unknown, actual: unknown): boolean =>
  compare({ value: expected }, { value: actual }, { value: comparator }).hits.value;

describe('toolsCompareAgentValues — leaf comparators', () => {
  it.each([
    ['same text', 'A', 'A', true],
    ['case differs', 'A', 'a', false],
    ['union: list against text', ['A'], 'A', false],
    ['union: same list', ['A', 'B'], ['A', 'B'], true],
    ['list in another order', ['A', 'B'], ['B', 'A'], false],
    ['text against number', '1', 1, false],
  ])('exact: %s', (_name, expected, actual, equal) => {
    expect(isEqual({ compare: 'exact' }, expected, actual)).toBe(equal);
  });

  it.each([
    ['another notation of the same number', 1210, 1210.0, 0, true],
    ['floating point noise with tolerance 0', 0.3, 0.1 + 0.2, 0, true],
    ['a real difference with tolerance 0', 0.3, 0.30001, 0, false],
    ['a cent over a large amount', 1234567.89, 1234567.9, 0, false],
    ['inside the tolerance, at its edge', 10, 10.5, 0.5, true],
    ['outside the tolerance', 10, 10.51, 0.5, false],
    ['a text instead of a number', 10, '10', 0, false],
  ])('number: %s', (_name, expected, actual, tolerance, equal) => {
    expect(isEqual({ compare: 'number', tolerance }, expected, actual)).toBe(equal);
  });

  it.each([
    ['swapped day and month', '2026-05-03', '2026-03-05', false],
    ['a time of day', '2026-05-03', '2026-05-03T23:30:00.000Z', true],
    ['day first with slashes', '2026-05-03', '03/05/2026', true],
    ['day first with dots and one digit', '2026-05-03', '3.5.2026', true],
    ['year first with slashes', '2026-05-03', '2026/5/3', true],
    ['not a date on both sides', 'on receipt', ' On  receipt ', true],
    ['a date against a text', '2026-05-03', 'on receipt', false],
  ])('date: %s', (_name, expected, actual, equal) => {
    expect(isEqual({ compare: 'date' }, expected, actual)).toBe(equal);
  });

  it.each([
    ['case and spaces', 'ACME  Ltd', ' acme ltd ', true],
    ['composed and decomposed accents', 'Jos\u00e9', 'Jose\u0301', true],
    ['an accent', 'Jos\u00e9', 'Jose', false],
    ['union: each item of a list', ['A ', 'b'], ['a', 'B'], true],
    ['union: list against text', ['a'], 'a', false],
  ])('text: %s', (_name, expected, actual, equal) => {
    expect(isEqual({ compare: 'text' }, expected, actual)).toBe(equal);
  });

  it.each([
    ['extra items and another order', ['b', 'a'], ['a', 'c', 'b'], true],
    ['a missing item', ['a', 'b'], ['a'], false],
    ['nothing expected', [], ['a'], true],
    ['two empty lists', [], [], true],
    ['no list at all', [], null, false],
  ])('containsAll: %s', (_name, expected, actual, equal) => {
    expect(isEqual({ compare: 'containsAll' }, expected, actual)).toBe(equal);
  });

  it('none: the field is not compared and has no row', () => {
    const result = compare({ value: 'a' }, { value: 'b' }, { value: { compare: 'none' } });

    expect(result).toEqual({ hits: {}, differences: [] });
  });

  it('expects null to be answered with null or nothing', () => {
    expect(isEqual({ compare: 'exact' }, null, null)).toBe(true);
    expect(compare({ value: null }, {}, { value: { compare: 'exact' } }).hits.value).toBe(true);
    expect(isEqual({ compare: 'exact' }, null, '')).toBe(false);
  });

  it('counts a value the answer lacks as a difference, with null as the answered value', () => {
    const { hits, differences } = compare({ value: 'a' }, {}, { value: { compare: 'exact' } });

    expect(hits).toEqual({ value: false });
    expect(differences).toMatchObject([
      { fieldPath: 'value', answeredValue: null, finalValue: 'a' },
    ]);
  });
});

describe('toolsCompareAgentValues — partial expected values', () => {
  const fields: Fields = {
    'header.total': { compare: 'number', tolerance: 0 },
    'header.date': { compare: 'date' },
    note: { compare: 'text' },
  };

  it('does not compare a field that is not sent, at any depth', () => {
    const result = compare(
      { header: { total: 10 } },
      { header: { total: 10, date: '2026-01-01' }, note: 'x' },
      fields,
    );

    expect(result).toEqual({ hits: { header: true }, differences: [] });
  });

  it('reports an object as one row and each of its differences by its own path', () => {
    const result = compare(
      { header: { total: 10, date: '2026-05-03' }, note: 'x' },
      { header: { total: 11, date: '2026-03-05' }, note: 'x' },
      fields,
    );

    expect(result.hits).toEqual({ header: false, note: true });
    expect(result.differences.map((difference) => difference.fieldPath)).toEqual([
      'header.total',
      'header.date',
    ]);
  });

  it('reports one difference for an object that is missing, and the row as a miss', () => {
    const result = compare({ header: { total: 10 } }, { header: null }, fields);

    expect(result.hits).toEqual({ header: false });
    expect(result.differences).toMatchObject([
      { fieldPath: 'header', answeredValue: null, finalValue: { total: 10 } },
    ]);
  });
});

describe('toolsCompareAgentValues — lists', () => {
  const fields: Fields = {
    'header[].code': { compare: 'exact' },
    'header[].value': { compare: 'text' },
  };
  const listKeys = { header: ['code'] };
  const list = (...entries: [string, string][]) => ({
    header: entries.map(([code, value]) => ({ code, value })),
  });

  it('matches a keyed list by key whatever its order, with a row per key', () => {
    const result = compare(
      list(['date', 'a'], ['total', 'b']),
      list(['total', 'b'], ['date', 'a']),
      fields,
      listKeys,
    );

    expect(result).toEqual({
      hits: { header: true, 'header[date]': true, 'header[total]': true },
      differences: [],
    });
  });

  it('names the key of the value that differs', () => {
    const result = compare(
      list(['date', 'a'], ['total', 'b']),
      list(['date', 'a'], ['total', 'c']),
      fields,
      listKeys,
    );

    expect(result.hits).toEqual({ header: true, 'header[date]': true, 'header[total]': false });
    expect(result.differences).toMatchObject([
      { fieldPath: 'header[total].value', answeredValue: 'c', finalValue: 'b' },
    ]);
  });

  it('counts a missing item in its row and an extra one in the row of the list', () => {
    const result = compare(list(['date', 'a']), list(['total', 'b']), fields, listKeys);

    // The rows come only from what is expected, so every execution of a case has the same ones.
    expect(result.hits).toEqual({ header: false, 'header[date]': false });
    expect(result.differences).toMatchObject([
      { fieldPath: 'header[date]', answeredValue: null, finalValue: { code: 'date' } },
      { fieldPath: 'header[total]', answeredValue: { code: 'total' }, finalValue: null },
    ]);
  });

  it('keeps the same rows when the list is not answered at all', () => {
    const result = compare(list(['date', 'a']), { header: null }, fields, listKeys);

    expect(result.hits).toEqual({ header: false, 'header[date]': false });
    expect(result.differences.map((difference) => difference.fieldPath)).toEqual(['header']);
  });

  it('does not let a duplicate key hide a difference, in any order', () => {
    const extra = compare(
      list(['date', 'a']),
      list(['date', 'a'], ['date', 'x']),
      fields,
      listKeys,
    );
    const swapped = compare(
      list(['date', 'a'], ['date', 'b']),
      list(['date', 'b'], ['date', 'a']),
      fields,
      listKeys,
    );
    const changed = compare(
      list(['date', 'a'], ['date', 'b']),
      list(['date', 'b'], ['date', 'x']),
      fields,
      listKeys,
    );

    expect(extra.hits.header).toBe(false);
    expect(extra.differences.map((difference) => difference.fieldPath)).toEqual(['header[date]#2']);
    expect(swapped.differences).toEqual([]);
    expect(changed.hits['header[date]']).toBe(false);
    expect(changed.differences).toMatchObject([{ answeredValue: 'x', finalValue: 'a' }]);
  });

  it('checks that an expected empty list is answered empty', () => {
    expect(compare({ header: [] }, { header: [] }, fields, listKeys).hits).toEqual({
      header: true,
    });
    expect(compare({ header: [] }, list(['date', 'a']), fields, listKeys).hits).toEqual({
      header: false,
    });
  });

  it('matches a list without key by position, so a missing or extra item is a difference', () => {
    const positional: Fields = { 'items[].code': { compare: 'exact' } };
    const result = compare(
      { items: [{ code: 'a' }, { code: 'b' }] },
      { items: [{ code: 'b' }] },
      positional,
    );
    const longer = compare({ items: [] }, { items: [{ code: 'a' }] }, positional);

    expect(result.hits).toEqual({ items: false });
    expect(result.differences.map((difference) => difference.fieldPath)).toEqual([
      'items[0].code',
      'items[1]',
    ]);
    expect(longer.differences.map((difference) => difference.fieldPath)).toEqual(['items[0]']);
  });

  it('reports a list nested in the items of a list by the inner key, over every outer item', () => {
    const nested: Fields = {
      'lines[].position': { compare: 'number', tolerance: 0 },
      'lines[].fields[].code': { compare: 'exact' },
      'lines[].fields[].value': { compare: 'exact' },
    };
    const keys = { lines: ['position'], 'lines[].fields': ['code'] };
    const line = (position: number, total: string, unit: string) => ({
      position,
      fields: [
        { code: 'total', value: total },
        { code: 'unit', value: unit },
      ],
    });

    const result = compare(
      { lines: [line(1, '10', 'h'), line(2, '20', 'h')] },
      { lines: [line(2, '21', 'h'), line(1, '10', 'h')] },
      nested,
      keys,
    );

    expect(result.hits).toEqual({
      lines: true,
      'lines[].fields[total]': false,
      'lines[].fields[unit]': true,
    });
    expect(result.differences).toMatchObject([
      { fieldPath: 'lines[2].fields[total].value', answeredValue: '21', finalValue: '20' },
    ]);
  });

  it('names a composite key with its values and keeps a long path within its column', () => {
    const composite: Fields = { 'taxes[].amount': { compare: 'number', tolerance: 0 } };
    const keys = { taxes: ['kind', 'rate'] };
    const item = (kind: string, amount: number) => ({ kind, rate: 21, amount });

    const short = compare(
      { taxes: [item('VAT', 1)] },
      { taxes: [item('VAT', 2)] },
      composite,
      keys,
    );
    const long = compare(
      { taxes: [item('a'.repeat(400), 1), item('a'.repeat(401), 1)] },
      { taxes: [item('a'.repeat(400), 2), item('a'.repeat(401), 2)] },
      composite,
      keys,
    );
    const paths = long.differences.map((difference) => difference.fieldPath);

    expect(short.differences[0].fieldPath).toBe('taxes[VAT, 21].amount');
    expect(paths.every((path) => path.length <= 255)).toBe(true);
    expect(new Set(paths).size).toBe(2);
  });
});
