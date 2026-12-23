import { toolsValidateAgentAnswer } from './tools-validate-agent-answer.function.js';

const outputSchema = JSON.stringify({
  type: 'object',
  additionalProperties: false,
  required: ['total', 'lines'],
  properties: {
    total: { type: ['number', 'null'] },
    lines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['code'],
        properties: { code: { type: 'string', enum: ['A'] } },
      },
    },
  },
});

const failureOf = (text: string): string => {
  try {
    toolsValidateAgentAnswer(text, outputSchema);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
};

describe('toolsValidateAgentAnswer', () => {
  it('returns the parsed answer', () => {
    expect(toolsValidateAgentAnswer('{"total":null,"lines":[{"code":"A"}]}', outputSchema)).toEqual(
      { total: null, lines: [{ code: 'A' }] },
    );
  });

  it.each([
    ['total', '{"total":"secret-value","lines":[]}'],
    ['lines[0].code', '{"total":1,"lines":[{"code":"secret-value"}]}'],
    ['lines[0].code', '{"total":1,"lines":[{}]}'],
    ['lines', '{"total":1}'],
  ])('names the path %s and never a value', (path, text) => {
    expect(failureOf(text)).toContain(`"${path}"`);
    expect(failureOf(text)).not.toContain('secret-value');
  });

  it('names no extra key the model invented', () => {
    const message = failureOf('{"total":1,"lines":[],"secret-value":1}');

    expect(message).not.toBe('');
    expect(message).not.toContain('secret-value');
  });

  it('does not repeat an answer that is not JSON', () => {
    const message = failureOf('secret-value is not JSON');

    expect(message).toContain('not valid JSON');
    expect(message).not.toContain('secret-value');
  });
});
