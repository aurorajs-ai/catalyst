/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantStatusDto } from '@api/tools/assistant-usage/index.js';
import { ToolsGetAssistantStatusAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] assistant-usage')
@Controller('tools/assistant-usage/get-assistant-status')
@Auth('tools.assistant.ask')
export class ToolsGetAssistantStatusAssistantUsageController {
  constructor(private readonly handler: ToolsGetAssistantStatusAssistantUsageHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-assistant-status assistant-usage' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAssistantStatusDto,
  })
  async main() {
    return await this.handler.main();
  }
}
