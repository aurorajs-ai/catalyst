/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicyDto,
  ToolsCreateAssistantUsagePolicyDto,
} from '@api/tools/assistant-usage-policy/index.js';
import { ToolsCreateAssistantUsagePolicyHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policy/create')
@Auth('tools.assistantUsagePolicy.create')
export class ToolsCreateAssistantUsagePolicyController {
  constructor(private readonly handler: ToolsCreateAssistantUsagePolicyHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create assistant-usage-policy' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsAssistantUsagePolicyDto,
  })
  async main(
    @Body() payload: ToolsCreateAssistantUsagePolicyDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
