/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsPaginateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policies/paginate')
@Auth('tools.assistantUsagePolicy.get')
export class ToolsPaginateAssistantUsagePoliciesController {
  constructor(private readonly handler: ToolsPaginateAssistantUsagePoliciesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate assistant-usage-policies' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
