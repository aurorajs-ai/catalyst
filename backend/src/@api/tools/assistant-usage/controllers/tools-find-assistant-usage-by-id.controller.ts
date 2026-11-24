/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsageDto } from '@api/tools/assistant-usage/index.js';
import { ToolsFindAssistantUsageByIdHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/find')
@Auth('tools.assistantUsage.get')
export class ToolsFindAssistantUsageByIdController {
  constructor(private readonly handler: ToolsFindAssistantUsageByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find assistant-usage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAssistantUsageDto,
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
