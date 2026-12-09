/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsageDto } from '@api/tools/assistant-usage/index.js';
import { ToolsGetAssistantUsagesHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usages/get')
@Auth('tools.assistantUsage.get')
export class ToolsGetAssistantUsagesController {
  constructor(private readonly handler: ToolsGetAssistantUsagesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get assistant-usages according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAssistantUsageDto],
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
