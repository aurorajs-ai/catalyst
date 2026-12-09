import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
} from '@api/graphql.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsUpdateOwnAssistantConversationService } from '../update-own/tools-update-own-assistant-conversation.service.js';
import { ToolsRateAssistantAnswerAssistantConversationHandler } from './tools-rate-assistant-answer-assistant-conversation.handler.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TURN_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const { USEFUL, NOT_USEFUL } = ToolsAssistantConversationFeedbackEnum;
const { MISSING_INFO } = ToolsAssistantConversationFeedbackReasonEnum;

describe('ToolsRateAssistantAnswerAssistantConversationHandler', () => {
  let handler: ToolsRateAssistantAnswerAssistantConversationHandler;
  const updateOwnService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();
    updateOwnService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsRateAssistantAnswerAssistantConversationHandler,
        { provide: ToolsUpdateOwnAssistantConversationService, useValue: updateOwnService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsRateAssistantAnswerAssistantConversationHandler);
  });

  it('stores a not useful rating with its reason on the turn of the account', async () => {
    const result = await handler.main(
      { id: TURN_ID, feedback: NOT_USEFUL, feedbackReason: MISSING_INFO },
      ACCOUNT_ID,
      handlerMeta,
    );

    expect(result).toBe(true);
    expect(updateOwnService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { id: TURN_ID, feedback: NOT_USEFUL, feedbackReason: MISSING_INFO },
      handlerMeta,
    );
  });

  it('refuses a not useful rating without a reason and writes nothing', async () => {
    await expect(
      handler.main({ id: TURN_ID, feedback: NOT_USEFUL }, ACCOUNT_ID, handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(updateOwnService.main).not.toHaveBeenCalled();
  });

  it('refuses a reason outside the enum and writes nothing', async () => {
    await expect(
      handler.main(
        { id: TURN_ID, feedback: NOT_USEFUL, feedbackReason: 'BOGUS' as never },
        ACCOUNT_ID,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateOwnService.main).not.toHaveBeenCalled();
  });

  it('clears a previous reason when the answer is rated useful', async () => {
    await handler.main(
      { id: TURN_ID, feedback: USEFUL, feedbackReason: MISSING_INFO },
      ACCOUNT_ID,
      handlerMeta,
    );

    expect(updateOwnService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { id: TURN_ID, feedback: USEFUL, feedbackReason: null },
      handlerMeta,
    );
  });

  it('refuses a payload without feedback', async () => {
    await expect(handler.main({ id: TURN_ID } as never, ACCOUNT_ID, handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(updateOwnService.main).not.toHaveBeenCalled();
  });

  it('propagates the not-found error of a turn that is not the caller own', async () => {
    updateOwnService.main.mockRejectedValue(new Error('ToolsAssistantConversation not found'));

    await expect(
      handler.main(
        { id: TURN_ID, feedback: NOT_USEFUL, feedbackReason: MISSING_INFO },
        ACCOUNT_ID,
        handlerMeta,
      ),
    ).rejects.toThrow('ToolsAssistantConversation not found');
  });
});
