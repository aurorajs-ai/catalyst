import { toolsAgentOutputPaths } from './tools-agent-output-paths.function.js';

const text = { type: 'string' };
const object = (properties: object) => ({ type: 'object', properties });
const nullable = (schema: object) => ({ anyOf: [schema, { type: 'null' }] });

describe('toolsAgentOutputPaths', () => {
  it('lists every field and list item by path, through nullable objects and lists', () => {
    const schema = JSON.stringify(
      object({
        category: text,
        header: nullable(object({ total: { type: ['number', 'null'] } })),
        matches: { type: 'array', items: object({ value: text }) },
        keywords: nullable({ type: 'array', items: text }),
      }),
    );

    expect([...toolsAgentOutputPaths(schema)]).toEqual([
      'category',
      'header',
      'header.total',
      'matches',
      'matches[]',
      'matches[].value',
      'keywords',
      'keywords[]',
    ]);
  });
});
