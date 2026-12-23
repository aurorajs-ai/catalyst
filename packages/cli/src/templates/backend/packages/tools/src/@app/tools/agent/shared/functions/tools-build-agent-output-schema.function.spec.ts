import { toolsBuildAgentOutputSchema } from './tools-build-agent-output-schema.function.js';

const outputSchema = JSON.stringify({
  type: 'object',
  properties: {
    zeta: { type: 'string' },
    header: {
      anyOf: [{ type: 'object', properties: { total: { type: 'number' } } }, { type: 'null' }],
    },
    lines: { type: 'array', items: { type: 'string' } },
  },
});

describe('toolsBuildAgentOutputSchema', () => {
  it('puts each description on its path and keeps the order of the keys', () => {
    const schema = toolsBuildAgentOutputSchema(outputSchema, {
      zeta: 'Z',
      header: 'H',
      'header.total': 'T',
      'lines[]': 'L',
    });

    expect(JSON.stringify(schema)).toBe(
      JSON.stringify({
        type: 'object',
        properties: {
          zeta: { type: 'string', description: 'Z' },
          header: {
            anyOf: [
              { type: 'object', properties: { total: { type: 'number', description: 'T' } } },
              { type: 'null' },
            ],
            description: 'H',
          },
          lines: { type: 'array', items: { type: 'string', description: 'L' } },
        },
      }),
    );
  });
});
