/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversationDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsFindAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/find')
@Auth('tools.assistantConversation.get')
export class ToolsFindAssistantConversationController {
  constructor(private readonly handler: ToolsFindAssistantConversationHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find assistant-conversation according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAssistantConversationDto,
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
