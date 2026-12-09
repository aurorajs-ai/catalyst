/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversationDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsFindAssistantConversationByIdHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/find')
@Auth('tools.assistantConversation.get')
export class ToolsFindAssistantConversationByIdController {
  constructor(private readonly handler: ToolsFindAssistantConversationByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find assistant-conversation by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAssistantConversationDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
