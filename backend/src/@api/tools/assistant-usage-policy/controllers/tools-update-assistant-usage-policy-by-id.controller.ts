/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicyDto,
  ToolsUpdateAssistantUsagePolicyByIdDto,
} from '@api/tools/assistant-usage-policy/index.js';
import { ToolsUpdateAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policy/update')
@Auth('tools.assistantUsagePolicy.update')
export class ToolsUpdateAssistantUsagePolicyByIdController {
  constructor(private readonly handler: ToolsUpdateAssistantUsagePolicyByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update assistant-usage-policy by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsAssistantUsagePolicyDto,
  })
  async main(
    @Body() payload: ToolsUpdateAssistantUsagePolicyByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
