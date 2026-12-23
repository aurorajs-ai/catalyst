/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { ToolsCreateAssistantCaseDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsCreateAssistantCaseAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// The handler also requires `tools.agentCase.load`.
@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/create-assistant-case')
@Auth('tools.assistantConversation.get')
export class ToolsCreateAssistantCaseAssistantConversationController {
  constructor(private readonly handler: ToolsCreateAssistantCaseAssistantConversationHandler) {}

  @Post()
  @ApiOperation({ summary: 'create-assistant-case assistant-conversation' })
  @ApiCreatedResponse({
    description: 'The id of the test case.',
    type: String,
  })
  async main(
    @Body() payload: ToolsCreateAssistantCaseDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount.dPermissions.all, { timezone });
  }
}
