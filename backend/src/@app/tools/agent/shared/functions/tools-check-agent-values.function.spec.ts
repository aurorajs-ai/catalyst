import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { toolsCheckAgentValues } from './tools-check-agent-values.function.js';

const item = {
  type: 'object',
  additionalProperties: false,
  required: ['code', 'value'],
  properties: {
    code: { type: 'string' },
    value: { anyOf: [{ type: 'number' }, { type: 'null' }] },
  },
};
const major = {
  outputSchema: JSON.stringify({
    type: 'object',
    additionalProperties: false,
    required: ['category', 'header', 'rows'],
    properties: {
      category: { type: 'string', enum: ['BUG', 'QUESTION'] },
      header: {
        anyOf: [
          {
            type: 'object',
            additionalProperties: false,
            required: ['total', 'date'],
            properties: { total: { type: 'number' }, date: { type: 'string' } },
          },
          { type: 'null' },
        ],
      },
      rows: { type: 'array', items: item },
    },
  }),
  comparators: { fields: {}, listKeys: { rows: ['code'] } },
};

const messageOf = (values: unknown): string => {
  try {
    toolsCheckAgentValues(values, major);
  } catch (error) {
    expect(error).toBeInstanceOf(ToolsAgentRunError);
    expect((error as ToolsAgentRunError).code).toBe('INVALID_VALUES');
    return (error as Error).message;
  }
  return '';
};

describe('toolsCheckAgentValues', () => {
  it('accepts a part of the output shape, at any depth', () => {
    expect(messageOf({ header: { total: 1 }, rows: [{ code: 'a' }] })).toBe('');
    expect(messageOf({ header: null, category: 'BUG' })).toBe('');
    expect(messageOf({})).toBe('');
  });

  it('names a field the agent does not have, at any depth', () => {
    expect(messageOf({ nope: 1 })).toContain('"nope"');
    expect(messageOf({ header: { nope: 1 } })).toContain('"header.nope"');
    expect(messageOf({ rows: [{ code: 'a', nope: 1 }] })).toContain('"rows[0].nope"');
  });

  it('names the path of a value of another type, never the value', () => {
    expect(messageOf({ header: { total: 'secret' } })).toContain('"header.total"');
    expect(messageOf({ header: { total: 'secret' } })).not.toContain('secret');
    expect(messageOf({ category: 'secret' })).not.toContain('secret');
    expect(messageOf('secret')).toContain('"(root)"');
  });

  it('demands the key of an item of a keyed list', () => {
    expect(messageOf({ rows: [{ value: 1 }] })).toContain('"rows[0].code"');
  });
});
