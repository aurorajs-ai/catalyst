/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { ToolsUpdateAssistantConversationByIdDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsRateAssistantAnswerAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-conversation')
@Controller('tools/assistant-conversation/rate-assistant-answer')
@Auth('tools.assistantConversation.update')
export class ToolsRateAssistantAnswerAssistantConversationController {
  constructor(private readonly handler: ToolsRateAssistantAnswerAssistantConversationHandler) {}

  @Put()
  @ApiOperation({ summary: 'rate-assistant-answer assistant-conversation' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAssistantConversationByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
