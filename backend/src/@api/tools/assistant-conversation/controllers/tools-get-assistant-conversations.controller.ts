/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversationDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsGetAssistantConversationsHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversations/get')
@Auth('tools.assistantConversation.get')
export class ToolsGetAssistantConversationsController {
  constructor(private readonly handler: ToolsGetAssistantConversationsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get assistant-conversations according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAssistantConversationDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
