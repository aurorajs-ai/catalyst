/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicyDto,
  ToolsCreateAssistantUsagePolicyDto,
} from '@api/tools/assistant-usage-policy/index.js';
import { ToolsCreateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policies/create')
@Auth('tools.assistantUsagePolicy.create')
export class ToolsCreateAssistantUsagePoliciesController {
  constructor(private readonly handler: ToolsCreateAssistantUsagePoliciesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create assistant-usage-policies in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsAssistantUsagePolicyDto],
  })
  @ApiBody({ type: [ToolsCreateAssistantUsagePolicyDto] })
  async main(
    @Body() payload: ToolsCreateAssistantUsagePolicyDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
