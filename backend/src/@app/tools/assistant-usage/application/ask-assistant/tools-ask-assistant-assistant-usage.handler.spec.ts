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

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const ROLE_ID = '11111111-1111-4111-8111-111111111111';
const CONVERSATION_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const QUESTION = 'How do I create an invoice? (question-marker-7731)';
const ANSWER = 'Press New in the invoices list. (answer-marker-5521)';

const principal = {
  accountId: ACCOUNT_ID,
  roleIds: [ROLE_ID],
  permissions: ['purchase.invoice.get'],
};
const payload = {
  lang: 'en',
  conversationId: CONVERSATION_ID,
  question: QUESTION,
  sectionIds: ['sec-1', 'sec-2'],
};

const action = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  route: `/invoices/${id}`,
  kind: 'open' as const,
  label: `Label ${id}`,
  ...overrides,
});

const sections = [
  {
    id: 'sec-1',
    chapterId: 'chap-1',
    title: 'Invoices',
    text: 'Press New.',
    screen: 'Invoice list',
    route: '/billing/invoice',
    linkedFrom: null,
    actions: [action('act-1', { kind: 'create', tourId: 'tour-1' })],
  },
  {
    id: 'sec-2',
    chapterId: 'chap-1',
    title: 'Invoice states',
    text: 'States.',
    screen: null,
    route: null,
    linkedFrom: 'sec-1',
    actions: [action('act-1', { kind: 'create', tourId: 'tour-1' }), action('act-2')],
  },
];

const modelOutput = (overrides: Record<string, unknown> = {}) => ({
  answer: ANSWER,
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1' }],
  usage: { inputTokens: 120, outputTokens: 30 },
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
    handler.main({ ...payload, ...overrides }, principal, { timezone: 'UTC' });

  beforeEach(async () => {
    vi.clearAllMocks();
    quota.check.mockResolvedValue(ASSISTANT_QUOTA_VERDICT.ALLOWED);
    quota.record.mockResolvedValue(undefined);
    reader.read.mockResolvedValue(sections);
    model.ask.mockResolvedValue(modelOutput());
    turns.main.mockResolvedValue(undefined);
    conversationWindow.main.mockResolvedValue([]);
    keyValueConfig.getKeyValue.mockResolvedValue(2000);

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

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledTimes(2);
    });
  });

  describe('invalid input', () => {
    it.each([
      ['a conversationId that is not a UUID', { conversationId: 'not-a-uuid' }],
      ['a lang longer than its column', { lang: 'x'.repeat(11) }],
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
        sections: [
          {
            id: 'sec-1',
            title: 'Invoices',
            text: 'Press New.',
            screen: 'Invoice list',
            route: '/billing/invoice',
            linkedFrom: null,
          },
          {
            id: 'sec-2',
            title: 'Invoice states',
            text: 'States.',
            screen: null,
            route: null,
            linkedFrom: 'sec-1',
          },
        ],
        actions: [
          { id: 'act-1', label: 'Label act-1', kind: 'create' },
          { id: 'act-2', label: 'Label act-2', kind: 'open' },
        ],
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
          },
        ],
      });
    });

    it('gives a null tour to an action that declares none', async () => {
      model.ask.mockResolvedValue(modelOutput({ chosenActions: [{ actionId: 'act-2' }] }));

      const result = await ask();

      expect(result.actions).toEqual([
        {
          actionId: 'act-2',
          label: 'Label act-2',
          route: '/invoices/act-2',
          kind: 'open',
          tourId: null,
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
            { actionId: 'forbidden-act' },
            { actionId: 'act-2' },
            { actionId: 'act-2' },
          ],
        }),
      );

      const result = await ask();

      expect(result.actions.map((item) => item.actionId)).toEqual(['act-2']);
      expect(result.answer).toBe(ANSWER);
    });

    it('never offers an action the reader filtered out for the principal', async () => {
      reader.read.mockResolvedValue([{ ...sections[0], actions: [] }]);
      model.ask.mockResolvedValue(modelOutput({ chosenActions: [{ actionId: 'act-1' }] }));

      const result = await ask();

      expect(model.ask.mock.calls[0][0].actions).toEqual([]);
      expect(result.actions).toEqual([]);
    });
  });

  describe('usage', () => {
    it('records the tokens of the call for the account', async () => {
      await ask();

      expect(quota.record).toHaveBeenCalledWith(ACCOUNT_ID, { inputTokens: 120, outputTokens: 30 });
    });

    it('records the tokens also when the answer declines the question', async () => {
      model.ask.mockResolvedValue(
        modelOutput({ coverage: 'NOT_FOUND', citedSectionIds: [], chosenActions: [] }),
      );

      const result = await ask();

      expect(result.coverage).toBe('NOT_FOUND');
      expect(quota.record).toHaveBeenCalledWith(ACCOUNT_ID, { inputTokens: 120, outputTokens: 30 });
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
      expect(quota.record).toHaveBeenCalledWith(ACCOUNT_ID, { inputTokens: 90, outputTokens: 12 });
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
        modelOutput({ citedSectionIds: ['sec-1', 'invented'], chosenActions: [{ actionId: 'x' }] }),
      );

      const result = await ask();

      expect(turns.main).toHaveBeenCalledWith(
        {
          id: result.turnId,
          accountId: ACCOUNT_ID,
          conversationId: CONVERSATION_ID,
          lang: 'en',
          question: QUESTION,
          answer: ANSWER,
          coverage: ToolsAssistantConversationCoverageEnum.ANSWERED,
          sentSectionIds: ['sec-1', 'sec-2'],
          citedSectionIds: ['sec-1'],
          inputTokens: 120,
          outputTokens: 30,
          offeredActionIds: ['act-1', 'act-2'],
          isTourCompleted: false,
        },
        { timezone: 'UTC' },
      );
    });

    it('stores the turn of the account of the token, never one named by the payload', async () => {
      await handler.main({ ...payload, accountId: 'attacker' } as typeof payload, principal, {
        timezone: 'UTC',
      });

      expect(turns.main.mock.calls[0][0].accountId).toBe(ACCOUNT_ID);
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
});
