/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsMaxAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/max')
@Auth('tools.assistantUsage.get')
export class ToolsMaxAssistantUsageController {
  constructor(private readonly handler: ToolsMaxAssistantUsageHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Max a column of assistant-usages according to query' })
  @ApiOkResponse({ description: 'The column maximum has been found successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
