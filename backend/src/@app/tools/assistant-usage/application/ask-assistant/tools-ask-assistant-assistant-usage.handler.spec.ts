import { ToolsAssistantConversationCoverageEnum } from '@api/graphql.js';
import {
  ToolsCreateAssistantTurnService,
  ToolsGetAssistantConversationWindowService,
} from '@app/tools/assistant-conversation/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ManualSectionReader } from '@aurora/modules/manual/domain/index.js';
import { HttpException, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  TOOLS_ASSISTANT_MODEL,
  ToolsAssistantModelError,
  ToolsAssistantModelLimitError,
} from '../../domain/tools-assistant-model.port.js';
import {
  ASSISTANT_QUOTA_VERDICT,
  ToolsAssistantQuotaService,
} from '../quota/tools-assistant-quota.service.js';
import {
  MAX_ASSISTANT_PREVIOUS_TURNS,
  MAX_ASSISTANT_SECTIONS,
  ToolsAskAssistantAssistantUsageHandler,
} from './tools-ask-assistant-assistant-usage.handler.js';
import { toolsAssistantErrorCode } from './tools-assistant-errors.function.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const ACCOUNT_USERNAME = 'maria.lopez';
const ROLE_ID = '11111111-1111-4111-8111-111111111111';
const CONVERSATION_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const QUESTION = 'How do I create an invoice? (question-marker-7731)';
const ANSWER = 'Press New in the invoices list. (answer-marker-5521)';

const principal = {
  accountId: ACCOUNT_ID,
  accountUsername: ACCOUNT_USERNAME,
  roleIds: [ROLE_ID],
  permissions: ['purchase.invoice.get'],
};
const payload: {
  lang: string;
  conversationId: string;
  question: string;
  sectionIds: string[];
  form?: unknown;
  screen?: unknown;
  route?: unknown;
} = {
  lang: 'en',
  conversationId: CONVERSATION_ID,
  question: QUESTION,
  sectionIds: ['sec-1', 'sec-2'],
};

const PRIORITY_PREFILL = { field: 'priority', options: ['NORMAL', 'EXPRESS'] };

const action = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  route: `/invoices/${id}`,
  kind: 'open' as const,
  label: `Label ${id}`,
  prefill: [] as { field: string; options: string[] }[],
  ...overrides,
});

const formField = (overrides: Record<string, unknown> = {}) => ({
  name: 'priority',
  label: 'Priority (snapshot-marker-9913)',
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
  errors: [] as string[],
  ...overrides,
});

const form = {
  formId: 'billing.invoice',
  mode: 'new',
  fields: [
    formField(),
    formField({ name: 'isUrgent', label: 'Urgent', kind: 'boolean', options: [], value: false }),
  ],
};

const screen = {
  screenId: 'billing.invoice',
  status: { label: 'In review (screen-marker-4417)' },
  issues: ['Doubtful document'],
  actions: [{ label: 'Accept review', available: false, missingConditions: ['No supplier'] }],
  facts: [{ label: 'Total', value: '1.210,00' }],
  rows: [{ label: 'Lines', count: 2, rows: [{ label: '1. Bolt', warnings: ['Unmatched tax'] }] }],
};

const sections = [
  {
    id: 'sec-1',
    chapterId: 'chap-1',
    title: 'Invoices',
    text: 'Press New.',
    screen: 'Invoice list',
    route: '/billing/invoice',
    navPath: ['Platform', 'Billing', 'Invoices'],
    linkedFrom: null,
    actions: [
      action('act-1', {
        kind: 'create',
        tourId: 'tour-1',
        detailMode: 'dialog',
        prefill: [PRIORITY_PREFILL],
      }),
    ],
  },
  {
    id: 'sec-2',
    chapterId: 'chap-1',
    title: 'Invoice states',
    text: 'States.',
    screen: null,
    route: null,
    navPath: [],
    linkedFrom: 'sec-1',
    actions: [
      action('act-1', {
        kind: 'create',
        tourId: 'tour-1',
        detailMode: 'dialog',
        prefill: [PRIORITY_PREFILL],
      }),
      action('act-2'),
    ],
  },
];

const MODELS_TABLE = {
  'claude-haiku-5-5': { hosting: 'HOSTED', inputPricePerMTok: 0.1, outputPricePerMTok: 0.5 },
  'google/gemma-4-e4b': { hosting: 'SELF_HOSTED', inputPricePerMTok: 0, outputPricePerMTok: 0 },
};

const modelOutput = (overrides: Record<string, unknown> = {}) => ({
  answer: ANSWER,
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1', prefill: [] }],
  formWrites: [],
  focusFields: [],
  usage: { inputTokens: 120, outputTokens: 30 },
  model: 'claude-haiku-5-5',
  agentVersion: '1.2',
  ...overrides,
});

describe('ToolsAskAssistantAssistantUsageHandler', () => {
  let handler: ToolsAskAssistantAssistantUsageHandler;
  const quota = { check: vi.fn(), record: vi.fn() };
  const reader = { read: vi.fn() };
  const model = { ask: vi.fn() };
  const turns = { main: vi.fn() };
  const conversationWindow = { main: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn() };
  const logSpies: ReturnType<typeof vi.spyOn>[] = [];

  const rejection = async (promise: Promise<unknown>): Promise<HttpException> => {
    try {
      await promise;
    } catch (error) {
      return error as HttpException;
    }
    throw new Error('Expected the call to reject');
  };

  const ask = (overrides: Partial<typeof payload> = {}) =>
    handler.main({ ...payload, ...overrides } as never, principal, { timezone: 'UTC' });

  beforeEach(async () => {
    vi.clearAllMocks();
    quota.check.mockResolvedValue(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    quota.record.mockResolvedValue(undefined);
    reader.read.mockResolvedValue(sections);
    model.ask.mockResolvedValue(modelOutput());
    turns.main.mockResolvedValue(undefined);
    conversationWindow.main.mockResolvedValue([]);
    keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
      key === 'tools.assistant.models' ? MODELS_TABLE : 2000,
    );

    for (const method of ['log', 'warn', 'error', 'debug', 'verbose', 'fatal'] as const) {
      logSpies.push(vi.spyOn(Logger.prototype, method).mockImplementation(() => undefined));
    }

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAskAssistantAssistantUsageHandler,
        { provide: ToolsAssistantQuotaService, useValue: quota },
        { provide: ManualSectionReader, useValue: reader },
        { provide: TOOLS_ASSISTANT_MODEL, useValue: model },
        { provide: ToolsCreateAssistantTurnService, useValue: turns },
        { provide: ToolsGetAssistantConversationWindowService, useValue: conversationWindow },
        { provide: ToolsKeyValueConfigService, useValue: keyValueConfig },
      ],
    }).compile();

    handler = moduleRef.get(ToolsAskAssistantAssistantUsageHandler);
  });

  afterEach(() => {
    logSpies.splice(0).forEach((spy) => spy.mockRestore());
  });

  describe('question length', () => {
    it('refuses a question longer than the limit before the quota, the model and any write', async () => {
      keyValueConfig.getKeyValue.mockResolvedValue(10);

      const error = await rejection(ask({ question: 'x'.repeat(11) }));

      expect(error.getStatus()).toBe(400);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantQuestionTooLong',
        placeholders: { maxLength: '10' },
      });
      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith('tools.assistant.maxQuestionLength');
      expect(conversationWindow.main).not.toHaveBeenCalled();
      expect(quota.check).not.toHaveBeenCalled();
      expect(reader.read).not.toHaveBeenCalled();
      expect(model.ask).not.toHaveBeenCalled();
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('allows a question of exactly the limit', async () => {
      keyValueConfig.getKeyValue.mockResolvedValue(10);

      await expect(ask({ question: 'x'.repeat(10) })).resolves.toMatchObject({
        coverage: 'ANSWERED',
      });
    });

    it.each([null, undefined])('has no limit when the value is %j', async (value) => {
      keyValueConfig.getKeyValue.mockResolvedValue(value);

      await expect(ask({ question: 'x'.repeat(100000) })).resolves.toMatchObject({
        coverage: 'ANSWERED',
      });
    });

    it('reads the limit on every call', async () => {
      await ask();
      await ask();

      expect(
        keyValueConfig.getKeyValue.mock.calls.filter(
          ([key]) => key === 'tools.assistant.maxQuestionLength',
        ),
      ).toHaveLength(2);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['a conversationId that is not a UUID', { conversationId: 'not-a-uuid' }],
      ['a lang longer than its column', { lang: 'x'.repeat(11) }],
      ['a route that is not a string', { route: 5 }],
      ['a route longer than its limit', { route: `/${'x'.repeat(200)}` }],
    ])('refuses %s before the quota, the model and any write', async (_label, overrides) => {
      const error = await rejection(ask(overrides));

      expect(error.getStatus()).toBe(400);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantInvalidInput',
      });
      expect(quota.check).not.toHaveBeenCalled();
      expect(reader.read).not.toHaveBeenCalled();
      expect(model.ask).not.toHaveBeenCalled();
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('allows a route of exactly its limit', async () => {
      await expect(ask({ route: `/${'x'.repeat(199)}` })).resolves.toMatchObject({
        coverage: 'ANSWERED',
      });
    });

    it('allows a lang of exactly the column length', async () => {
      await expect(ask({ lang: 'x'.repeat(10) })).resolves.toMatchObject({ coverage: 'ANSWERED' });
    });
  });

  describe('turn insert failure', () => {
    it('logs no question or answer text and throws a translated error without the original message', async () => {
      turns.main.mockRejectedValue(
        new Error(`Failed query: insert ... params: ${QUESTION}, ${ANSWER}`),
      );

      const error = await rejection(ask());

      expect(error.getStatus()).toBe(500);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantTurnNotStored',
      });
      expect(JSON.stringify(error.getResponse())).not.toContain('question-marker-7731');
      expect(error.message).not.toContain('question-marker-7731');
      expect(error.message).not.toContain('answer-marker-5521');
      expect(logSpies.flatMap((spy) => spy.mock.calls).length).toBeGreaterThan(0);
      expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toMatch(
        /question-marker-7731|answer-marker-5521/,
      );
    });
  });

  describe('quota refusal', () => {
    it.each([
      [ASSISTANT_QUOTA_VERDICT.DISABLED, 'tools.error.assistantDisabled'],
      [ASSISTANT_QUOTA_VERDICT.GLOBAL_CAP, 'tools.error.assistantGlobalCap'],
      [ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT, 'tools.error.assistantAccountLimit'],
    ])(
      'refuses %s with its translated message and never reaches the model',
      async (verdict, key) => {
        quota.check.mockResolvedValue(verdict);

        const error = await rejection(ask());

        expect(error.getResponse()).toMatchObject({ translation: key });
        expect(model.ask).not.toHaveBeenCalled();
        expect(reader.read).not.toHaveBeenCalled();
        expect(conversationWindow.main).not.toHaveBeenCalled();
        expect(quota.record).not.toHaveBeenCalled();
        expect(turns.main).not.toHaveBeenCalled();
      },
    );

    it('checks the quota of the principal account and roles', async () => {
      await ask();

      expect(quota.check).toHaveBeenCalledWith({ accountId: ACCOUNT_ID, roleIds: [ROLE_ID] });
    });
  });

  describe('the monthly limit of the assistant agent', () => {
    it('refuses with its own translated message, stores no turn and records no usage', async () => {
      model.ask.mockRejectedValue(new ToolsAssistantModelLimitError('limit reached'));

      const error = await rejection(ask());

      expect(error.getStatus()).toBe(429);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantAgentLimit',
      });
      expect(toolsAssistantErrorCode(error)).toBe('AGENT_LIMIT');
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });
  });

  describe('unreadable models table', () => {
    it('fails before the model is called and spends nothing', async () => {
      keyValueConfig.getKeyValue.mockImplementation(async (key: string) => {
        if (key === 'tools.assistant.models') throw new SyntaxError('Unexpected token');
        return 2000;
      });

      await expect(ask()).rejects.toThrow(SyntaxError);

      expect(model.ask).not.toHaveBeenCalled();
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });
  });

  describe('what is sent to the model', () => {
    it('reads the sections with the permissions of the principal', async () => {
      await ask();

      expect(reader.read).toHaveBeenCalledWith({
        lang: 'en',
        sectionIds: ['sec-1', 'sec-2'],
        permissions: ['purchase.invoice.get'],
      });
    });

    it('caps the number of sections asked for', async () => {
      const many = Array.from({ length: MAX_ASSISTANT_SECTIONS + 5 }, (_, i) => `sec-${i}`);

      await ask({ sectionIds: many });

      expect(reader.read.mock.calls[0][0].sectionIds).toEqual(
        many.slice(0, MAX_ASSISTANT_SECTIONS),
      );
    });

    it('sends the sections and the allowed actions the reader returned, once each', async () => {
      await ask();

      expect(model.ask).toHaveBeenCalledWith({
        question: QUESTION,
        lang: 'en',
        channel: 'text',
        sections: [
          {
            id: 'sec-1',
            title: 'Invoices',
            text: 'Press New.',
            screen: 'Invoice list',
            route: '/billing/invoice',
            navPath: ['Platform', 'Billing', 'Invoices'],
            linkedFrom: null,
          },
          {
            id: 'sec-2',
            title: 'Invoice states',
            text: 'States.',
            screen: null,
            route: null,
            navPath: [],
            linkedFrom: 'sec-1',
          },
        ],
        actions: [
          { id: 'act-1', label: 'Label act-1', kind: 'create', prefill: [PRIORITY_PREFILL] },
          { id: 'act-2', label: 'Label act-2', kind: 'open', prefill: [] },
        ],
        form: null,
        screen: null,
        openScreen: null,
        previousTurns: [],
      });
    });

    it('reads the window of the token account and the payload conversation, and sends its turns', async () => {
      conversationWindow.main.mockResolvedValue([
        { question: 'earlier question', answer: 'earlier answer' },
      ]);

      await ask();

      expect(conversationWindow.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        CONVERSATION_ID,
        MAX_ASSISTANT_PREVIOUS_TURNS,
      );
      expect(model.ask.mock.calls[0][0].previousTurns).toStrictEqual([
        { question: 'earlier question', answer: 'earlier answer' },
      ]);
    });
  });

  describe('the response', () => {
    it('returns the turn id, the answer, the coverage, the citations and the actions', async () => {
      const result = await ask();

      expect(result).toEqual({
        turnId: expect.stringMatching(/^[0-9a-f-]{36}$/),
        answer: ANSWER,
        coverage: 'ANSWERED',
        citations: [{ sectionId: 'sec-1', chapterId: 'chap-1', title: 'Invoices' }],
        actions: [
          {
            actionId: 'act-1',
            label: 'Label act-1',
            route: '/invoices/act-1',
            kind: 'create',
            tourId: 'tour-1',
            detailMode: 'dialog',
            prefill: [],
          },
        ],
        formWrites: [],
        focusField: null,
      });
    });

    it('gives a null tour to an action that declares none', async () => {
      model.ask.mockResolvedValue(
        modelOutput({ chosenActions: [{ actionId: 'act-2', prefill: [] }] }),
      );

      const result = await ask();

      expect(result.actions).toEqual([
        {
          actionId: 'act-2',
          label: 'Label act-2',
          route: '/invoices/act-2',
          kind: 'open',
          tourId: null,
          detailMode: null,
          prefill: [],
        },
      ]);
    });

    it('drops cited ids that were not sent, and repeated ones', async () => {
      model.ask.mockResolvedValue(
        modelOutput({ citedSectionIds: ['sec-2', 'invented', 'sec-2', 'sec-1'] }),
      );

      const result = await ask();

      expect(result.citations.map((citation) => citation.sectionId)).toEqual(['sec-2', 'sec-1']);
    });

    it('drops chosen actions that were never offered, and repeated ones', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          chosenActions: [
            { actionId: 'forbidden-act', prefill: [] },
            { actionId: 'act-2', prefill: [] },
            { actionId: 'act-2', prefill: [] },
          ],
        }),
      );

      const result = await ask();

      expect(result.actions.map((item) => item.actionId)).toEqual(['act-2']);
      expect(result.answer).toBe(ANSWER);
    });

    it('never offers an action the reader filtered out for the principal', async () => {
      reader.read.mockResolvedValue([{ ...sections[0], actions: [] }]);
      model.ask.mockResolvedValue(
        modelOutput({ chosenActions: [{ actionId: 'act-1', prefill: [] }] }),
      );

      const result = await ask();

      expect(model.ask.mock.calls[0][0].actions).toEqual([]);
      expect(result.actions).toEqual([]);
    });
  });

  describe('action prefill', () => {
    const chosen = (prefill: { field: string; value: string }[]) =>
      modelOutput({ chosenActions: [{ actionId: 'act-1', prefill }] });

    it('keeps the values of the fields the action declares and drops the others, still returning the action', async () => {
      model.ask.mockResolvedValue(
        chosen([
          { field: 'priority', value: 'EXPRESS' },
          { field: 'reference', value: 'A-1' },
        ]),
      );

      const result = await ask();

      expect(result.actions).toHaveLength(1);
      expect(result.actions[0].prefill).toEqual([{ field: 'priority', value: 'EXPRESS' }]);
    });

    it('drops every value of an action that declares no prefill field, and keeps the action', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          chosenActions: [
            { actionId: 'act-2', prefill: [{ field: 'priority', value: 'EXPRESS' }] },
          ],
        }),
      );

      const result = await ask();

      expect(result.actions.map((item) => item.actionId)).toEqual(['act-2']);
      expect(result.actions[0].prefill).toEqual([]);
    });

    it('does not check the value itself: the open form does it when it writes', async () => {
      model.ask.mockResolvedValue(chosen([{ field: 'priority', value: 'NOT-AN-OPTION' }]));

      const result = await ask();

      expect(result.actions[0].prefill).toEqual([{ field: 'priority', value: 'NOT-AN-OPTION' }]);
    });
  });

  describe('the form snapshot', () => {
    it('sends the snapshot to the model, and null when the question carries none', async () => {
      await ask({ form });
      await ask();

      expect(model.ask.mock.calls[0][0].form).toEqual(form);
      expect(model.ask.mock.calls[1][0].form).toBeNull();
    });

    it('keeps a write and a focus on a field of the snapshot', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          formWrites: [{ field: 'priority', value: 'EXPRESS' }],
          focusFields: ['isUrgent'],
        }),
      );

      const result = await ask({ form });

      expect(result.formWrites).toEqual([{ field: 'priority', value: 'EXPRESS' }]);
      expect(result.focusField).toBe('isUrgent');
    });

    it('drops writes and focus for a field the snapshot does not hold', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          formWrites: [
            { field: 'reference', value: 'A-1' },
            { field: 'priority', value: 'EXPRESS' },
          ],
          focusFields: ['reference', 'isUrgent'],
        }),
      );

      const result = await ask({ form });

      expect(result.formWrites).toEqual([{ field: 'priority', value: 'EXPRESS' }]);
      expect(result.focusField).toBe('isUrgent');
    });

    it('drops writes and focus when the question carried no snapshot', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          formWrites: [{ field: 'priority', value: 'EXPRESS' }],
          focusFields: ['priority'],
        }),
      );

      const result = await ask();

      expect(result.formWrites).toEqual([]);
      expect(result.focusField).toBeNull();
    });

    it.each([
      ['a string', 'priority'],
      ['fields that are not a list', { formId: 'a', mode: 'new', fields: {} }],
      ['a missing formId', { mode: 'new', fields: [] }],
      ['a field without a name', { ...form, fields: [formField({ name: undefined })] }],
      ['a field flag that is not a boolean', { ...form, fields: [formField({ isMasked: 'no' })] }],
      [
        'a disabled flag that is not a boolean',
        { ...form, fields: [formField({ isDisabled: 1 })] },
      ],
      ['an option that is not an object', { ...form, fields: [formField({ options: ['A'] })] }],
      ['an error that is not a string', { ...form, fields: [formField({ errors: [1] })] }],
    ])('refuses %s before the quota and the model', async (_label, invalid) => {
      const error = await rejection(ask({ form: invalid }));

      expect(error.getStatus()).toBe(400);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantInvalidInput',
      });
      expect(quota.check).not.toHaveBeenCalled();
      expect(model.ask).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('stores and logs nothing of the snapshot', async () => {
      model.ask.mockResolvedValue(
        modelOutput({ formWrites: [{ field: 'priority', value: 'EXPRESS' }] }),
      );

      await ask({ form });

      expect(JSON.stringify(turns.main.mock.calls)).not.toContain('snapshot-marker-9913');
      expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toContain(
        'snapshot-marker-9913',
      );
      expect(Object.keys(turns.main.mock.calls[0][0])).not.toContain('form');
    });
  });

  describe('the screen context', () => {
    it('reaches the model, and is null when absent', async () => {
      await ask({ screen });
      await ask();

      expect(model.ask.mock.calls[0][0].screen).toEqual(screen);
      expect(model.ask.mock.calls[1][0].screen).toBeNull();
    });

    it('travels together with the form', async () => {
      await ask({ form, screen });

      expect(model.ask.mock.calls[0][0].form).toEqual(form);
      expect(model.ask.mock.calls[0][0].screen).toEqual(screen);
    });

    it.each([
      ['a string', 'invoice'],
      ['a screenId without the bc.module pattern', { ...screen, screenId: 'invoice' }],
      [
        'an action without available',
        { ...screen, actions: [{ label: 'a', missingConditions: [] }] },
      ],
      ['a list over its limit', { ...screen, issues: Array(21).fill('a') }],
    ])('refuses %s before the quota, the provider and any write', async (_label, invalid) => {
      const error = await rejection(ask({ screen: invalid }));

      expect(error.getStatus()).toBe(400);
      expect(error.getResponse()).toMatchObject({
        translation: 'tools.error.assistantInvalidScreen',
      });
      expect(quota.check).not.toHaveBeenCalled();
      expect(reader.read).not.toHaveBeenCalled();
      expect(model.ask).not.toHaveBeenCalled();
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('stores and logs nothing of the screen text', async () => {
      await ask({ screen });
      model.ask.mockRejectedValueOnce(new ToolsAssistantModelError('The request failed.'));
      await rejection(ask({ screen }));

      expect(JSON.stringify(turns.main.mock.calls)).not.toContain('screen-marker-4417');
      expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toContain(
        'screen-marker-4417',
      );
      expect(Object.keys(turns.main.mock.calls[0][0])).not.toContain('screen');
    });
  });

  describe('the open screen', () => {
    it('names the screen of the sent sections the route belongs to, also without a screen context', async () => {
      await ask({ route: '/billing/invoice/edit/9' });

      expect(model.ask.mock.calls[0][0].screen).toBeNull();
      expect(model.ask.mock.calls[0][0].openScreen).toEqual({
        route: '/billing/invoice',
        title: 'Invoice list',
      });
    });

    it('sends the route asked from when no sent section documents it', async () => {
      await ask({ route: '/iam/role' });

      expect(model.ask.mock.calls[0][0].openScreen).toEqual({ route: '/iam/role', title: null });
    });

    it('is null when the question carries no route', async () => {
      await ask();

      expect(model.ask.mock.calls[0][0].openScreen).toBeNull();
    });
  });

  describe('usage', () => {
    it('records the tokens of the call for the account', async () => {
      await ask();

      expect(quota.record).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, username: ACCOUNT_USERNAME },
        { inputTokens: 120, outputTokens: 30 },
      );
    });

    it('records the tokens also when the answer declines the question', async () => {
      model.ask.mockResolvedValue(
        modelOutput({ coverage: 'NOT_FOUND', citedSectionIds: [], chosenActions: [] }),
      );

      const result = await ask();

      expect(result.coverage).toBe('NOT_FOUND');
      expect(quota.record).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, username: ACCOUNT_USERNAME },
        { inputTokens: 120, outputTokens: 30 },
      );
    });

    it('records nothing and stores nothing on a provider error without usage', async () => {
      model.ask.mockRejectedValue(new ToolsAssistantModelError('The Anthropic request failed.'));

      const error = await rejection(ask());

      expect(error.getResponse()).toMatchObject({ translation: 'tools.error.assistantProvider' });
      expect(quota.record).not.toHaveBeenCalled();
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('records the tokens of a provider error that carries usage, and stores no turn', async () => {
      model.ask.mockRejectedValue(
        new ToolsAssistantModelError('Unknown coverage.', { inputTokens: 90, outputTokens: 12 }),
      );

      const error = await rejection(ask());

      expect(error.getResponse()).toMatchObject({ translation: 'tools.error.assistantProvider' });
      expect(quota.record).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, username: ACCOUNT_USERNAME },
        { inputTokens: 90, outputTokens: 12 },
      );
      expect(turns.main).not.toHaveBeenCalled();
    });

    it('treats any other failure of the model as a provider error without usage', async () => {
      model.ask.mockRejectedValue(new Error('socket hang up'));

      const error = await rejection(ask());

      expect(error.getResponse()).toMatchObject({ translation: 'tools.error.assistantProvider' });
      expect(quota.record).not.toHaveBeenCalled();
    });
  });

  describe('the stored turn', () => {
    it('keeps the question, the answer, the coverage, the ids, the tokens and the offered actions', async () => {
      model.ask.mockResolvedValue(
        modelOutput({
          citedSectionIds: ['sec-1', 'invented'],
          chosenActions: [{ actionId: 'x', prefill: [] }],
        }),
      );

      const result = await ask();

      expect(turns.main).toHaveBeenCalledWith(
        {
          id: result.turnId,
          accountId: ACCOUNT_ID,
          accountUsername: ACCOUNT_USERNAME,
          conversationId: CONVERSATION_ID,
          lang: 'en',
          question: QUESTION,
          answer: ANSWER,
          coverage: ToolsAssistantConversationCoverageEnum.ANSWERED,
          sentSectionIds: ['sec-1', 'sec-2'],
          citedSectionIds: ['sec-1'],
          inputTokens: 120,
          outputTokens: 30,
          model: 'claude-haiku-5-5',
          agentVersion: '1.2',
          modelHosting: 'HOSTED',
          estimatedCost: expect.closeTo(0.000027, 10),
          offeredActionIds: ['act-1', 'act-2'],
          isTourCompleted: false,
        },
        { timezone: 'UTC' },
      );
    });

    describe('model, hosting and estimated cost', () => {
      it('stores the model the provider returned, not the configured one', async () => {
        keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
          key === 'tools.assistant.models'
            ? MODELS_TABLE
            : key === 'tools.assistant.model'
              ? 'claude-haiku-5-5'
              : 2000,
        );
        model.ask.mockResolvedValue(modelOutput({ model: 'google/gemma-4-e4b' }));

        await ask();

        expect(turns.main.mock.calls[0][0]).toMatchObject({
          model: 'google/gemma-4-e4b',
          modelHosting: 'SELF_HOSTED',
          estimatedCost: 0,
        });
      });

      it('leaves hosting and cost null, never 0, when the model is absent from the table', async () => {
        model.ask.mockResolvedValue(modelOutput({ model: 'unlisted/model' }));

        await ask();

        const stored = turns.main.mock.calls[0][0];
        expect(stored.model).toBe('unlisted/model');
        expect(stored.modelHosting).toBeNull();
        expect(stored.estimatedCost).toBeNull();
      });

      it('leaves hosting and cost null when the table key has no value', async () => {
        keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
          key === 'tools.assistant.models' ? null : 2000,
        );

        await ask();

        const stored = turns.main.mock.calls[0][0];
        expect(stored.modelHosting).toBeNull();
        expect(stored.estimatedCost).toBeNull();
      });
    });

    it('stores the turn of the account of the token, never one named by the payload', async () => {
      await handler.main({ ...payload, accountId: 'attacker' } as typeof payload, principal, {
        timezone: 'UTC',
      });

      expect(turns.main.mock.calls[0][0].accountId).toBe(ACCOUNT_ID);
    });

    it('stores the username of the token, never one named by the payload', async () => {
      await handler.main({ ...payload, accountUsername: 'attacker' } as typeof payload, principal, {
        timezone: 'UTC',
      });

      expect(turns.main.mock.calls[0][0].accountUsername).toBe(ACCOUNT_USERNAME);
      expect(quota.record).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, username: ACCOUNT_USERNAME },
        expect.anything(),
      );
    });
  });

  describe('logging', () => {
    const logged = (): string => JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls));

    it('never writes the question or the answer, on success', async () => {
      await ask();

      expect(logged()).not.toContain('question-marker-7731');
      expect(logged()).not.toContain('answer-marker-5521');
    });

    it('logs the message of a ToolsAssistantModelError, which is written to be log-safe', async () => {
      model.ask.mockRejectedValue(new ToolsAssistantModelError('ANTHROPIC_API_KEY has no value.'));

      await rejection(ask());

      expect(logged()).toContain('ANTHROPIC_API_KEY has no value.');
    });

    it('logs only the name of any other provider error, never its message', async () => {
      model.ask.mockRejectedValue(new Error(`429 echo: ${QUESTION}`));

      await rejection(ask());

      expect(logSpies.flatMap((spy) => spy.mock.calls).length).toBeGreaterThan(0);
      expect(logged()).not.toContain('question-marker-7731');
    });

    it('logs the turn id and no text when the provider fails', async () => {
      model.ask.mockRejectedValue(
        new ToolsAssistantModelError('failed', { inputTokens: 1, outputTokens: 1 }),
      );

      await rejection(ask());

      const calls = logSpies.flatMap((spy) => spy.mock.calls);
      expect(calls.length).toBeGreaterThan(0);
      expect(logged()).toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
      expect(logged()).not.toContain('question-marker-7731');
    });
  });

  describe('prepare and finish, the two halves of main', () => {
    const ACCOUNT = { id: ACCOUNT_ID, username: ACCOUNT_USERNAME };
    const prepare = (overrides: Partial<typeof payload> = {}, channel: 'text' | 'voice' = 'text') =>
      handler.prepare({ ...payload, ...overrides } as never, principal, channel);

    describe('prepare', () => {
      it('returns the model input with the channel it was given and calls nothing that spends or stores', async () => {
        const voice = await prepare({ form, screen }, 'voice');
        const text = await prepare({ form, screen }, 'text');

        expect(voice.modelInput.channel).toBe('voice');
        expect(text.modelInput.channel).toBe('text');
        expect(voice.modelInput).toMatchObject({
          question: QUESTION,
          lang: 'en',
          form,
          screen,
          previousTurns: [],
        });
        expect(voice.turnId).toMatch(/^[0-9a-f-]{36}$/);
        expect(voice.turnId).not.toBe(text.turnId);
        expect(model.ask).not.toHaveBeenCalled();
        expect(quota.record).not.toHaveBeenCalled();
        expect(turns.main).not.toHaveBeenCalled();
      });

      it('sends to the model the same input as main does', async () => {
        await ask({ form, screen });
        const sentByMain = model.ask.mock.calls[0][0];

        const prepared = await prepare({ form, screen });

        expect(prepared.modelInput).toEqual(sentByMain);
      });

      it('fails on a malformed models table before the model is called and spends nothing', async () => {
        keyValueConfig.getKeyValue.mockImplementation(async (key: string) => {
          if (key === 'tools.assistant.models') throw new SyntaxError('Unexpected token');
          return 2000;
        });

        await expect(prepare({}, 'voice')).rejects.toThrow(SyntaxError);

        expect(model.ask).not.toHaveBeenCalled();
        expect(quota.record).not.toHaveBeenCalled();
      });

      it('refuses an invalid form before a too long question, and an invalid screen before it too', async () => {
        keyValueConfig.getKeyValue.mockResolvedValue(10);
        const long = 'x'.repeat(11);

        const byForm = await rejection(prepare({ question: long, form: { formId: 1 } }));
        const byScreen = await rejection(prepare({ question: long, screen: 'invoice' }));
        const byBoth = await rejection(
          prepare({ question: long, form: { formId: 1 }, screen: 'invoice' }),
        );

        expect(byForm.getResponse()).toMatchObject({
          translation: 'tools.error.assistantInvalidInput',
        });
        expect(byScreen.getResponse()).toMatchObject({
          translation: 'tools.error.assistantInvalidScreen',
        });
        expect(byBoth.getResponse()).toMatchObject({
          translation: 'tools.error.assistantInvalidInput',
        });
        expect(quota.check).not.toHaveBeenCalled();
      });

      it('refuses a too long question before the quota, and the quota before reading anything', async () => {
        keyValueConfig.getKeyValue.mockResolvedValue(10);
        quota.check.mockResolvedValue(ASSISTANT_QUOTA_VERDICT.ACCOUNT_LIMIT);

        const tooLong = await rejection(prepare({ question: 'x'.repeat(11) }));
        expect(tooLong.getResponse()).toMatchObject({
          translation: 'tools.error.assistantQuestionTooLong',
        });
        expect(quota.check).not.toHaveBeenCalled();

        const refused = await rejection(prepare({ question: 'short' }));
        expect(refused.getResponse()).toMatchObject({
          translation: 'tools.error.assistantAccountLimit',
        });
        expect(reader.read).not.toHaveBeenCalled();
        expect(conversationWindow.main).not.toHaveBeenCalled();
        expect(model.ask).not.toHaveBeenCalled();
      });
    });

    describe('finish', () => {
      it('records the usage, stores the turn and returns exactly what main returns', async () => {
        const output = modelOutput({
          citedSectionIds: ['sec-1', 'ghost', 'sec-1'],
          chosenActions: [
            {
              actionId: 'act-1',
              prefill: [
                { field: 'priority', value: 'EXPRESS' },
                { field: 'x', value: 'y' },
              ],
            },
            { actionId: 'never-offered', prefill: [] },
          ],
          formWrites: [
            { field: 'priority', value: 'EXPRESS' },
            { field: 'ghost', value: 'a' },
          ],
          focusFields: ['ghost', 'isUrgent'],
        });
        model.ask.mockResolvedValue(output);
        const viaMain = await ask({ form });
        const storedByMain = turns.main.mock.calls[0][0];
        vi.clearAllMocks();
        turns.main.mockResolvedValue(undefined);
        quota.record.mockResolvedValue(undefined);

        const prepared = await prepare({ form });
        const result = await handler.finish(prepared, output as never, principal, {
          timezone: 'UTC',
        });

        expect({ ...result, turnId: undefined }).toEqual({ ...viaMain, turnId: undefined });
        expect(result.turnId).toBe(prepared.turnId);
        expect(quota.record).toHaveBeenCalledWith(ACCOUNT, { inputTokens: 120, outputTokens: 30 });
        expect(turns.main).toHaveBeenCalledWith(
          { ...storedByMain, id: prepared.turnId },
          { timezone: 'UTC' },
        );
        expect(result.citations.map(({ sectionId }) => sectionId)).toEqual(['sec-1']);
        expect(result.actions.map(({ actionId }) => actionId)).toEqual(['act-1']);
        expect(result.actions[0].prefill).toEqual([{ field: 'priority', value: 'EXPRESS' }]);
        expect(result.formWrites).toEqual([{ field: 'priority', value: 'EXPRESS' }]);
        expect(result.focusField).toBe('isUrgent');
        expect(model.ask).not.toHaveBeenCalled();
      });

      it('stores the turn under the account of the principal and the conversation of the prepare', async () => {
        const prepared = await prepare();

        await handler.finish(prepared, modelOutput() as never, principal);

        expect(turns.main.mock.calls[0][0]).toMatchObject({
          id: prepared.turnId,
          accountId: ACCOUNT_ID,
          accountUsername: ACCOUNT_USERNAME,
          conversationId: CONVERSATION_ID,
          lang: 'en',
          question: QUESTION,
          answer: ANSWER,
          sentSectionIds: ['sec-1', 'sec-2'],
          offeredActionIds: ['act-1', 'act-2'],
        });
      });

      it('stores the model, hosting and estimated cost of the voice turn exactly as main stores them', async () => {
        const output = modelOutput({ model: 'claude-haiku-5-5' });
        model.ask.mockResolvedValue(output);
        await ask();
        const storedByMain = turns.main.mock.calls[0][0];
        vi.clearAllMocks();
        turns.main.mockResolvedValue(undefined);
        quota.record.mockResolvedValue(undefined);

        const prepared = await prepare({}, 'voice');
        await handler.finish(prepared, output as never, principal);

        const stored = turns.main.mock.calls[0][0];
        expect(stored).toMatchObject({
          model: 'claude-haiku-5-5',
          modelHosting: 'HOSTED',
          estimatedCost: storedByMain.estimatedCost,
        });
        expect(stored.estimatedCost).toBeCloseTo(0.000027, 10);
      });

      it('leaves hosting and cost null for a model that is not in the table', async () => {
        const prepared = await prepare({}, 'voice');

        await handler.finish(
          prepared,
          modelOutput({ model: 'unlisted/model' }) as never,
          principal,
        );

        expect(turns.main.mock.calls[0][0]).toMatchObject({
          model: 'unlisted/model',
          modelHosting: null,
          estimatedCost: null,
        });
      });

      it('records the usage before storing, and a failed store still throws the translated error', async () => {
        turns.main.mockRejectedValue(new Error(`insert ${QUESTION}`));
        const prepared = await prepare();

        const error = await rejection(handler.finish(prepared, modelOutput() as never, principal));

        expect(error.getResponse()).toMatchObject({
          translation: 'tools.error.assistantTurnNotStored',
        });
        expect(quota.record).toHaveBeenCalledOnce();
        expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toContain(
          'question-marker',
        );
      });
    });

    describe('recordFailure', () => {
      it('records the usage a ToolsAssistantModelError carries and throws the provider error', async () => {
        const prepared = await prepare();
        const failure = new ToolsAssistantModelError('Unknown coverage.', {
          inputTokens: 90,
          outputTokens: 12,
        });

        const error = await rejection(handler.recordFailure(prepared, failure, principal));

        expect(error.getResponse()).toMatchObject({ translation: 'tools.error.assistantProvider' });
        expect(quota.record).toHaveBeenCalledWith(ACCOUNT, { inputTokens: 90, outputTokens: 12 });
        expect(turns.main).not.toHaveBeenCalled();
      });

      it.each([
        ['an adapter error without usage', new ToolsAssistantModelError('The request failed.')],
        ['any other error', new Error(`socket hang up ${QUESTION}`)],
        ['a value that is not an error', 'boom'],
      ])('records nothing for %s', async (_label, failure) => {
        const prepared = await prepare();

        const error = await rejection(handler.recordFailure(prepared, failure, principal));

        expect(error.getResponse()).toMatchObject({ translation: 'tools.error.assistantProvider' });
        expect(quota.record).not.toHaveBeenCalled();
      });

      it('logs the turn id and never the question text', async () => {
        const prepared = await prepare();

        await rejection(handler.recordFailure(prepared, new Error(`echo ${QUESTION}`), principal));

        const logged = JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls));
        expect(logged).toContain(prepared.turnId);
        expect(logged).not.toContain('question-marker-7731');
      });
    });
  });
});
