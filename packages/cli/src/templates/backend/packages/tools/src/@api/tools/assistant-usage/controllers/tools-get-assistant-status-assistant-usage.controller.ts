/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { ToolsAssistantUsageDto } from '@api/tools/assistant-usage/index.js';
import { ToolsGetAssistantStatusAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/get-assistant-status')
@Auth('tools.assistantUsage.get')
export class ToolsGetAssistantStatusAssistantUsageController {
  constructor(private readonly handler: ToolsGetAssistantStatusAssistantUsageHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-assistant-status assistant-usage' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAssistantUsageDto,
  })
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
