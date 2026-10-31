import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsUpdateOwnAssistantConversationService } from './tools-update-own-assistant-conversation.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TURN_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';

describe('ToolsUpdateOwnAssistantConversationService', () => {
  let service: ToolsUpdateOwnAssistantConversationService;
  const repository = { updateById: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateOwnAssistantConversationService,
        { provide: ToolsDrizzleAssistantConversationRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ToolsUpdateOwnAssistantConversationService);
  });

  it('scopes the update to the calling account and writes only the given columns', async () => {
    repository.updateById.mockResolvedValue(undefined);

    await service.main(ACCOUNT_ID, { id: TURN_ID, openedActionId: 'action-1' }, handlerMeta);

    expect(repository.updateById).toHaveBeenCalledWith(
      { id: TURN_ID, openedActionId: 'action-1' },
      { constraint: { where: { accountId: { eq: ACCOUNT_ID } } }, handlerMeta },
    );
  });

  it('lets the repository not-found error through for a turn of another account', async () => {
    repository.updateById.mockRejectedValue(
      new NotFoundException('ToolsAssistantConversation not found'),
    );

    await expect(
      service.main(ACCOUNT_ID, { id: TURN_ID, openedActionId: 'action-1' }, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });
});
