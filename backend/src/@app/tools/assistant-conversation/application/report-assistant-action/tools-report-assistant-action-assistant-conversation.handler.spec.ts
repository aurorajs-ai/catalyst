import { Test } from '@nestjs/testing';
import { ToolsUpdateOwnAssistantConversationService } from '../update-own/tools-update-own-assistant-conversation.service.js';
import { ToolsReportAssistantActionAssistantConversationHandler } from './tools-report-assistant-action-assistant-conversation.handler.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TURN_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';

describe('ToolsReportAssistantActionAssistantConversationHandler', () => {
  let handler: ToolsReportAssistantActionAssistantConversationHandler;
  const updateOwnService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();
    updateOwnService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsReportAssistantActionAssistantConversationHandler,
        { provide: ToolsUpdateOwnAssistantConversationService, useValue: updateOwnService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsReportAssistantActionAssistantConversationHandler);
  });

  it('records the opened action and the completed tour on the turn of the account', async () => {
    const result = await handler.main(
      { id: TURN_ID, openedActionId: 'action-1', isTourCompleted: true },
      ACCOUNT_ID,
      handlerMeta,
    );

    expect(result).toBe(true);
    expect(updateOwnService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { id: TURN_ID, openedActionId: 'action-1', isTourCompleted: true },
      handlerMeta,
    );
  });

  it('does not touch the tour flag when the report omits it', async () => {
    await handler.main({ id: TURN_ID, openedActionId: 'action-1' }, ACCOUNT_ID, handlerMeta);

    expect(updateOwnService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { id: TURN_ID, openedActionId: 'action-1' },
      handlerMeta,
    );
  });

  it('propagates the not-found error of a turn that is not the caller own', async () => {
    updateOwnService.main.mockRejectedValue(new Error('ToolsAssistantConversation not found'));

    await expect(
      handler.main({ id: TURN_ID, openedActionId: 'action-1' }, ACCOUNT_ID, handlerMeta),
    ).rejects.toThrow('ToolsAssistantConversation not found');
  });
});
