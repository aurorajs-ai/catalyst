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
  actions: [
    {
      id: 'act-1',
      label: 'Create invoice',
      kind: 'create' as const,
      prefill: [
        { field: 'priority', options: ['NORMAL', 'EXPRESS'] },
        { field: 'isUrgent', options: ['true', 'false'] },
      ],
    },
  ],
  form: null,
  previousTurns: [],
};

const openForm = {
  formId: 'billing.invoice',
  mode: 'new',
  fields: [
    {
      name: 'priority',
      label: 'Priority',
      kind: 'enum',
      options: [
        { value: 'NORMAL', label: 'Normal' },
        { value: 'EXPRESS', label: 'Express' },
      ],
      value: 'NORMAL',
      isMasked: false,
      isDisabled: false,
      isRequired: true,
      isEmpty: false,
      errors: [],
    },
    {
      name: 'apiToken',
      label: 'Token',
      kind: 'other',
      options: [{ value: 'LEAKED-OPTION', label: 'Leaked option' }],
      value: 'secret-value-4417',
      isMasked: true,
      isDisabled: false,
      isRequired: false,
      isEmpty: false,
      errors: [],
    },
    {
      name: 'tier',
      label: 'Tier',
      kind: 'enum',
      options: [{ value: 'GOLD', label: 'Gold' }],
      value: 'GOLD',
      isMasked: false,
      isDisabled: true,
      isRequired: false,
      isEmpty: false,
      errors: [],
    },
  ],
};

const userText = (request: ReturnType<typeof toolsAnthropicBuildAssistantRequest>): string => {
  const [message] = request.messages;
  return typeof message.content === 'string' ? message.content : JSON.stringify(message.content);
};

describe('toolsAnthropicBuildAssistantRequest', () => {
  const request = toolsAnthropicBuildAssistantRequest(input, 'model-x');

  it('uses the given model and a structured output carrying the answer keys', () => {
    expect(request.model).toBe('model-x');
    expect(request.output_config?.format).toMatchObject({
      type: 'json_schema',
      schema: {
        required: [
          'answer',
          'coverage',
          'citedSectionIds',
          'chosenActions',
          'formWrites',
          'focusFields',
        ],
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

  describe('the open form', () => {
    const withForm = toolsAnthropicBuildAssistantRequest({ ...input, form: openForm }, 'model-x');

    it('sends no form block when the question is not asked from a form', () => {
      expect(userText(request)).not.toContain('<form');
    });

    it('sends a form block with its id and mode, and each field with its kind, value and options', () => {
      const text = userText(withForm);

      expect(text).toContain('<form id="billing.invoice" mode="new">');
      expect(text).toContain('</form>');
      expect(text).toMatch(/priority.*Priority.*enum/);
      expect(text).toContain('NORMAL');
      expect(text).toContain('Express');
    });

    it('shows a masked field by state only, never its value or options', () => {
      const text = userText(withForm);

      expect(text).toContain('apiToken');
      expect(text).toMatch(/apiToken.*masked/);
      expect(text).not.toContain('secret-value-4417');
      expect(text).not.toContain('LEAKED-OPTION');
      expect(text).not.toContain('Leaked option');
    });

    it('shows a disabled field as disabled, and an enabled one never', () => {
      const lines = userText(withForm).split('\n');
      const tier = lines.find((line) => line.includes('name: tier'));
      const priority = lines.find((line) => line.includes('name: priority'));

      expect(tier).toContain('| disabled');
      expect(priority).not.toContain('disabled');
    });

    it('lists, in each offered action, its prefill fields with their options', () => {
      const text = userText(request);

      expect(text).toContain('prefill: priority [NORMAL, EXPRESS], isUrgent [true, false]');
    });

    it('lists no prefill for an action that declares none', () => {
      const text = userText(
        toolsAnthropicBuildAssistantRequest(
          { ...input, actions: [{ id: 'act-9', label: 'Open', kind: 'open', prefill: [] }] },
          'model-x',
        ),
      );

      expect(text).toContain('act-9');
      expect(text).not.toContain('prefill');
    });

    it('tells the model when and what it may write, and not to announce the write', () => {
      const system = String(request.system);

      expect(system).toMatch(/only when the user asks/i);
      expect(system).toMatch(/enum.*boolean/i);
      expect(system).toMatch(/never say in the answer that a field was written/i);
      expect(system).toMatch(/focusFields/);
      expect(system).toMatch(/tell the user to fill a text field/i);
      expect(system).toMatch(/choose a relation value themselves/i);
    });

    it('keeps the system prompt identical with or without a form', () => {
      expect(withForm.system).toBe(request.system);
    });

    it('never puts a form block in a previous turn', () => {
      const turns = [{ question: 'earlier question', answer: 'earlier answer' }];
      const withBoth = toolsAnthropicBuildAssistantRequest(
        { ...input, form: openForm, previousTurns: turns },
        'model-x',
      );

      expect(withBoth.messages.slice(0, 2).map(({ content }) => String(content))).toStrictEqual([
        'earlier question',
        'earlier answer',
      ]);
      expect(String(withBoth.messages[2].content)).toContain('<form');
    });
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
