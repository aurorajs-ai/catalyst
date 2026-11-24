/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAskAssistantDto, ToolsAssistantAnswerDto } from '@api/tools/assistant-usage/index.js';
import { ToolsAskAssistantAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/ask-assistant')
@Auth('tools.assistant.ask')
export class ToolsAskAssistantAssistantUsageController {
  constructor(private readonly handler: ToolsAskAssistantAssistantUsageHandler) {}

  // The principal comes from the token, never from the payload.
  @Post()
  @ApiOperation({ summary: 'ask-assistant assistant-usage' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAssistantAnswerDto,
  })
  async main(
    @Body() payload: ToolsAskAssistantDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(
      payload,
      {
        accountId: currentAccount.id,
        accountUsername: currentAccount.username,
        roleIds: currentAccount.roles.map((role) => role.id),
        permissions: currentAccount.dPermissions.all,
      },
      { timezone },
    );
  }
}
