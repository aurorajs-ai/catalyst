/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicyDto } from '@api/tools/assistant-usage-policy/index.js';
import { ToolsGetAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policies/get')
@Auth('tools.assistantUsagePolicy.get')
export class ToolsGetAssistantUsagePoliciesController {
  constructor(private readonly handler: ToolsGetAssistantUsagePoliciesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get assistant-usage-policies according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAssistantUsagePolicyDto],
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
