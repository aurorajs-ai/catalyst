import { toolsBuildAgentExpectedValues } from './tools-build-agent-expected-values.function.js';
import { toolsCompareAgentValues } from './tools-compare-agent-values.function.js';

const comparators = {
  fields: {
    date: { compare: 'exact' as const },
    costCenter: { compare: 'exact' as const },
    'header[].value': { compare: 'exact' as const },
    'items[].code': { compare: 'exact' as const },
    'items[].note': { compare: 'exact' as const },
    'lines[].position': { compare: 'exact' as const },
    'lines[].fields[].value': { compare: 'exact' as const },
  },
  listKeys: { header: ['code'], lines: ['position'] },
};

/** The expected values of a case after discarding the differences at `discarded`. */
const build = (finalValues: object, output: object, discarded: string[]) => {
  const { differences } = toolsCompareAgentValues({
    expected: finalValues,
    actual: output,
    comparators,
  });
  const expected = toolsBuildAgentExpectedValues(
    finalValues,
    differences.filter((difference) => discarded.includes(difference.fieldPath)),
  );

  return { expected, paths: differences.map((difference) => difference.fieldPath) };
};

describe('toolsBuildAgentExpectedValues', () => {
  it('keeps the final values and drops a discarded field, without touching them', () => {
    const finalValues = { date: '2026-03-05', costCenter: 'B' };

    const { expected } = build(finalValues, { date: '2026-05-03', costCenter: 'A' }, [
      'costCenter',
    ]);

    expect(expected).toEqual({ date: '2026-03-05' });
    expect(finalValues).toEqual({ date: '2026-03-05', costCenter: 'B' });
  });

  it('drops the discarded value of an item and keeps the item', () => {
    const { expected } = build(
      { header: [{ code: 'a', value: 1 }] },
      { header: [{ code: 'a', value: 2 }] },
      ['header[a].value'],
    );

    expect(expected).toEqual({ header: [{ code: 'a' }] });
  });

  it('does not expect a discarded item that the answer lacked', () => {
    const { expected, paths } = build(
      {
        header: [
          { code: 'a', value: 1 },
          { code: 'b', value: 2 },
          { code: 'c', value: 3 },
        ],
      },
      { header: [{ code: 'b', value: 2 }] },
      ['header[a]', 'header[c]'],
    );

    expect(paths).toEqual(['header[a]', 'header[c]']);
    expect(expected).toEqual({ header: [{ code: 'b', value: 2 }] });
  });

  it('drops a discarded item and one nested in a later item of the same list', () => {
    const line = (position: number, values: number[]) => ({
      position,
      fields: values.map((value) => ({ value })),
    });

    const { expected, paths } = build(
      { lines: [line(1, [1]), line(2, [2]), line(3, [3])] },
      { lines: [line(2, []), line(3, [3])] },
      ['lines[1]', 'lines[2].fields[0]'],
    );

    expect(paths).toEqual(['lines[1]', 'lines[2].fields[0]']);
    expect(expected).toEqual({ lines: [line(2, []), line(3, [3])] });
  });

  it('accepts a discarded extra item of the answer, without expecting its values', () => {
    const keyed = build({ header: [] }, { header: [{ code: 'x', value: 9 }] }, ['header[x]']);
    const positional = build({ items: [] }, { items: [{ code: 'x', note: 'n' }] }, ['items[0]']);

    expect(keyed.expected).toEqual({ header: [{ code: 'x' }] });
    expect(positional.expected).toEqual({ items: [{}] });
    expect(
      toolsCompareAgentValues({
        expected: keyed.expected,
        actual: { header: [{ code: 'x', value: 123 }] },
        comparators,
      }).differences,
    ).toEqual([]);
  });
});
