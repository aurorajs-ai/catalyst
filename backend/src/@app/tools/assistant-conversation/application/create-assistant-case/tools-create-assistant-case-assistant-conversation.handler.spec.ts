import { ToolsAssistantConversationCoverageEnum } from '@api/graphql.js';
import { ToolsAgentCaseService } from '@app/tools/agent/shared/services/index.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/index.js';
import { ToolsFindAssistantConversationByIdService } from '@app/tools/assistant-conversation/application/find/tools-find-assistant-conversation-by-id.service.js';
import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsCreateAssistantCaseAssistantConversationHandler } from './tools-create-assistant-case-assistant-conversation.handler.js';

const TURN_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const CASE_ID = '0e0d8e2a-6f1d-4a7b-9b0e-6a0a2c1c9f11';
const TESTER = ['tools.assistantConversation.get', 'tools.agentCase.load'];
const TURN = {
  id: TURN_ID,
  accountId: 'ACCOUNT-ID',
  accountUsername: 'ACCOUNT-NAME',
  conversationId: 'CONVERSATION-ID',
  lang: 'es',
  question: 'How does John Doe create a key?',
  answer: 'THE ANSWER',
  coverage: 'NOT_FOUND',
  citedSectionIds: ['tools.key-value.other'],
};
const PAYLOAD = {
  turnId: TURN_ID,
  name: 'Creating a key',
  route: '/tools/key-value',
  coverage: ToolsAssistantConversationCoverageEnum.ANSWERED,
  citedSectionIds: ['tools.key-value.intro'],
};

describe('ToolsCreateAssistantCaseAssistantConversationHandler', () => {
  let handler: ToolsCreateAssistantCaseAssistantConversationHandler;
  const findByIdService = { main: vi.fn() };
  const caseService = { create: vi.fn() };

  beforeEach(async () => {
    findByIdService.main.mockReset().mockResolvedValue(TURN);
    caseService.create.mockReset().mockResolvedValue(CASE_ID);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateAssistantCaseAssistantConversationHandler,
        { provide: ToolsFindAssistantConversationByIdService, useValue: findByIdService },
        { provide: ToolsAgentCaseService, useValue: caseService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateAssistantCaseAssistantConversationHandler);
  });

  // @rule BR-TOOLS-ASSISTANT-CONVERSATION-001
  it('creates a case that holds the question and the screen, and nothing else of the turn', async () => {
    await expect(handler.main(PAYLOAD, TESTER)).resolves.toBe(CASE_ID);

    expect(caseService.create.mock.calls).toStrictEqual([
      [
        TOOLS_ASSISTANT_AGENT,
        {
          name: 'Creating a key',
          startingData: { question: TURN.question, lang: 'es', route: '/tools/key-value' },
          expectedValues: { coverage: 'ANSWERED', citedSectionIds: ['tools.key-value.intro'] },
        },
      ],
    ]);
  });

  it('holds only the edited question', async () => {
    await handler.main({ ...PAYLOAD, question: 'How is a key created?' }, TESTER);

    expect(caseService.create.mock.calls[0]![1].startingData.question).toBe(
      'How is a key created?',
    );
  });

  it.each(['tools.assistantConversation.get', 'tools.assistantConversation.update'])(
    'refuses an account without the permission to load test cases (%s)',
    async (permission) => {
      await expect(handler.main(PAYLOAD, [permission])).rejects.toThrow(ForbiddenException);
      expect(findByIdService.main).not.toHaveBeenCalled();
      expect(caseService.create).not.toHaveBeenCalled();
    },
  );

  it('fails as not found on a turn that does not exist', async () => {
    findByIdService.main.mockResolvedValue(undefined);

    await expect(handler.main(PAYLOAD, TESTER)).rejects.toThrow(NotFoundException);
    expect(caseService.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a blank question', { question: '   ' }],
    ['no route', { route: undefined }],
    ['no coverage', { coverage: undefined }],
    ['no sections', { citedSectionIds: undefined }],
  ])('refuses %s', async (_label, change) => {
    await expect(handler.main({ ...PAYLOAD, ...change } as any, TESTER)).rejects.toThrow(
      BadRequestException,
    );
    expect(caseService.create).not.toHaveBeenCalled();
  });

  it('answers what the agent refuses in a case as a bad request with its detail', async () => {
    caseService.create.mockRejectedValue(
      new ToolsAgentRunError('INVALID_VALUES', 'The value at "coverage" is required'),
    );

    await expect(handler.main(PAYLOAD, TESTER)).rejects.toThrow(
      new BadRequestException('The value at "coverage" is required'),
    );
  });
});
