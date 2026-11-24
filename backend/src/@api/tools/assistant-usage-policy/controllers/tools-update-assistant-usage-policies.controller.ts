/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicyDto,
  ToolsUpdateAssistantUsagePoliciesDto,
} from '@api/tools/assistant-usage-policy/index.js';
import { ToolsUpdateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policies/update')
@Auth('tools.assistantUsagePolicy.update')
export class ToolsUpdateAssistantUsagePoliciesController {
  constructor(private readonly handler: ToolsUpdateAssistantUsagePoliciesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update assistant-usage-policies' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsAssistantUsagePolicyDto,
  })
  async main(
    @Body('payload') payload: ToolsUpdateAssistantUsagePoliciesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
