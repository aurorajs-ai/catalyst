/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicyDto } from '@api/tools/assistant-usage-policy/index.js';
import { ToolsFindAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage-policy')
@Controller('tools/assistant-usage-policy/find')
@Auth('tools.assistantUsagePolicy.get')
export class ToolsFindAssistantUsagePolicyByIdController {
  constructor(private readonly handler: ToolsFindAssistantUsagePolicyByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find assistant-usage-policy by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAssistantUsagePolicyDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
