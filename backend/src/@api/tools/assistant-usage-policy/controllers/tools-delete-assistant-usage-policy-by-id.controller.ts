/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicyDto } from '@api/tools/assistant-usage-policy/index.js';
import { ToolsDeleteAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policy/delete')
@Auth('tools.assistantUsagePolicy.delete')
export class ToolsDeleteAssistantUsagePolicyByIdController {
  constructor(private readonly handler: ToolsDeleteAssistantUsagePolicyByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete assistant-usage-policy by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsAssistantUsagePolicyDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
