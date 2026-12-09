/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { ToolsReportAssistantActionDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsReportAssistantActionAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/report-assistant-action')
@Auth('tools.assistant.ask')
export class ToolsReportAssistantActionAssistantConversationController {
  constructor(private readonly handler: ToolsReportAssistantActionAssistantConversationHandler) {}

  // The turn is the caller's own: the account comes from the token, never from the payload.
  @Put()
  @ApiOperation({ summary: 'report-assistant-action assistant-conversation' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsReportAssistantActionDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount.id, { timezone });
  }
}
