import { toolsStripAgentNotStored } from './tools-strip-agent-not-stored.function.js';

describe('toolsStripAgentNotStored', () => {
  const value = {
    question: 'q',
    lang: 'es',
    header: { total: 1, note: 'n' },
    lines: [{ code: 'a', text: 't' }, { code: 'b', text: 'u' }, null],
    tags: ['x'],
  };

  it('removes fields, nested fields and fields of list items, without touching the value', () => {
    const copy = structuredClone(value);

    expect(
      toolsStripAgentNotStored(value, ['question', 'header.note', 'lines[].text', 'tags[]']),
    ).toEqual({
      lang: 'es',
      header: { total: 1 },
      lines: [{ code: 'a' }, { code: 'b' }, null],
      tags: [],
    });
    expect(value).toEqual(copy);
  });

  it('ignores a path the value does not have', () => {
    expect(toolsStripAgentNotStored({ a: null }, ['a.b', 'c[].d', 'e'])).toEqual({ a: null });
  });
});
