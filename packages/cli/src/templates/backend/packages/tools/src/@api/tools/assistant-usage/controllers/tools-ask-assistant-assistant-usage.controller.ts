/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { ToolsUpdateAssistantUsageByIdDto } from '@api/tools/assistant-usage/index.js';
import { ToolsAskAssistantAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/ask-assistant')
@Auth('tools.assistantUsage.update')
export class ToolsAskAssistantAssistantUsageController {
  constructor(private readonly handler: ToolsAskAssistantAssistantUsageHandler) {}

  @Post()
  @ApiOperation({ summary: 'ask-assistant assistant-usage' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAssistantUsageByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
