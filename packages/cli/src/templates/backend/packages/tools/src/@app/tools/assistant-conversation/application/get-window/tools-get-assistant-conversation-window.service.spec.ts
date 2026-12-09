import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { Test } from '@nestjs/testing';
import { ToolsGetAssistantConversationWindowService } from './tools-get-assistant-conversation-window.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const CONVERSATION_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';

describe('ToolsGetAssistantConversationWindowService', () => {
  let service: ToolsGetAssistantConversationWindowService;
  const repository = { get: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsGetAssistantConversationWindowService,
        { provide: ToolsDrizzleAssistantConversationRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ToolsGetAssistantConversationWindowService);
  });

  it('filters by the given account and conversation and asks for the newest `size` rows', async () => {
    repository.get.mockResolvedValue([]);

    await service.main(ACCOUNT_ID, CONVERSATION_ID, 5);

    expect(repository.get).toHaveBeenCalledWith({
      queryStatement: {
        where: {
          accountId: { eq: ACCOUNT_ID },
          conversationId: { eq: CONVERSATION_ID },
        },
        order: [{ field: 'rowId', dir: 'desc' }],
        limit: 5,
      },
    });
  });

  it('returns the rows oldest first, reduced to question and answer', async () => {
    repository.get.mockResolvedValue([
      { rowId: 3, question: 'q3', answer: 'a3', accountId: ACCOUNT_ID, lang: 'es' },
      { rowId: 2, question: 'q2', answer: 'a2', accountId: ACCOUNT_ID, lang: 'es' },
      { rowId: 1, question: 'q1', answer: 'a1', accountId: ACCOUNT_ID, lang: 'es' },
    ]);

    const turns = await service.main(ACCOUNT_ID, CONVERSATION_ID, 3);

    expect(turns).toStrictEqual([
      { question: 'q1', answer: 'a1' },
      { question: 'q2', answer: 'a2' },
      { question: 'q3', answer: 'a3' },
    ]);
  });
});
