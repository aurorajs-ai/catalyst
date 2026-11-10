import { toolsAnthropicBuildAssistantRequest } from './tools-anthropic-build-assistant-request.function.js';

const input = {
  question: 'How do I create an invoice?',
  lang: 'es',
  sections: [
    {
      id: 'sec-1',
      title: 'Invoices',
      text: 'Press New to create an invoice.',
      screen: 'Invoice list',
      route: '/billing/invoice',
      linkedFrom: null,
    },
    {
      id: 'sec-2',
      title: 'Create a record',
      text: 'Fill the form and press Save.',
      screen: null,
      route: null,
      linkedFrom: 'sec-1',
    },
  ],
  actions: [{ id: 'act-1', label: 'Create invoice', kind: 'create' as const }],
  previousTurns: [],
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

  it('sends the screen, the route and the linking section of each section', () => {
    const [first, second] = userText(request).match(/<section [^>]*>/g) ?? [];

    expect(first).toContain('screen="Invoice list"');
    expect(first).toContain('route="/billing/invoice"');
    expect(first).not.toContain('linkedFrom');
    expect(second).toContain('linkedFrom="sec-1"');
    expect(second).not.toContain('screen=');
    expect(second).not.toContain('route=');
  });

  it('tells the model to read a linked section as the steps of the screen that linked it', () => {
    expect(String(request.system)).toMatch(/linkedFrom.*screen of the section that linked it/i);
  });

  it('tells the model to declare PARTIAL when it declines a data question and cites where to find it', () => {
    expect(String(request.system)).toMatch(/business data.*cite that section and declare PARTIAL/i);
  });

  it('offers no action block when there is none', () => {
    const text = userText(
      toolsAnthropicBuildAssistantRequest({ ...input, actions: [] }, 'model-x'),
    );

    expect(text).not.toContain('act-1');
  });

  describe('previous turns', () => {
    const turns = [
      { question: 'first question', answer: 'first answer' },
      { question: 'second question', answer: 'second answer' },
    ];
    const withTurns = toolsAnthropicBuildAssistantRequest(
      { ...input, previousTurns: turns },
      'model-x',
    );

    it('sends exactly one user message when there are none', () => {
      expect(request.messages.map(({ role }) => role)).toStrictEqual(['user']);
    });

    it('sends each turn as a user and assistant pair before the current message, in order', () => {
      expect(withTurns.messages.map(({ role }) => role)).toStrictEqual([
        'user',
        'assistant',
        'user',
        'assistant',
        'user',
      ]);
      expect(withTurns.messages.slice(0, 4).map(({ content }) => content)).toStrictEqual([
        'first question',
        'first answer',
        'second question',
        'second answer',
      ]);
      expect(String(withTurns.messages[4].content)).toContain('How do I create an invoice?');
      expect(String(withTurns.messages[4].content)).toContain('sec-1');
    });

    it('keeps the system prompt first and identical whatever the turns', () => {
      expect(withTurns.system).toBe(request.system);
      expect(String(request.system)).toMatch(
        /only to understand what the current question refers to/i,
      );
    });
  });
});
