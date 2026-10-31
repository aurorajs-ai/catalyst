import { toolsAnthropicBuildAssistantRequest } from './tools-anthropic-build-assistant-request.function.js';

const input = {
  question: 'How do I create an invoice?',
  lang: 'es',
  sections: [
    { id: 'sec-1', title: 'Invoices', text: 'Press New to create an invoice.' },
    { id: 'sec-2', title: 'Suppliers', text: 'Suppliers are managed here.' },
  ],
  actions: [{ id: 'act-1', label: 'Create invoice', kind: 'create' as const }],
};

const userText = (request: ReturnType<typeof toolsAnthropicBuildAssistantRequest>): string => {
  const [message] = request.messages;
  return typeof message.content === 'string' ? message.content : JSON.stringify(message.content);
};

describe('toolsAnthropicBuildAssistantRequest', () => {
  const request = toolsAnthropicBuildAssistantRequest(input, 'model-x');

  it('uses the given model and a structured output carrying the four answer keys', () => {
    expect(request.model).toBe('model-x');
    expect(request.output_config?.format).toMatchObject({
      type: 'json_schema',
      schema: {
        required: ['answer', 'coverage', 'citedSectionIds', 'chosenActionIds'],
        properties: { coverage: { enum: ['ANSWERED', 'PARTIAL', 'NOT_FOUND'] } },
      },
    });
  });

  it('sends every section with its id, every offered action and the question', () => {
    const text = userText(request);

    expect(text).toContain('sec-1');
    expect(text).toContain('Press New to create an invoice.');
    expect(text).toContain('sec-2');
    expect(text).toContain('act-1');
    expect(text).toContain('Create invoice');
    expect(text).toContain('How do I create an invoice?');
    expect(text).toContain('es');
  });

  it('keeps the rules of the harness in the system prompt, not in the user text', () => {
    const system = String(request.system);

    expect(system).toMatch(/only from the sections/i);
    expect(system).toMatch(/business data/i);
    expect(system).toMatch(/only from the offered actions/i);
    expect(userText(request)).not.toMatch(/only from the sections/i);
  });

  it('offers no action block when there is none', () => {
    const text = userText(
      toolsAnthropicBuildAssistantRequest({ ...input, actions: [] }, 'model-x'),
    );

    expect(text).not.toContain('act-1');
  });
});
