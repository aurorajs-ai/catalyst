/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsGetSecretTemplateMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Controller, Get, HttpCode, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsGetSecretTemplateMailboxQueryDto } from '../dto/tools-get-secret-template-mailbox.dto.js';
import { ToolsMailboxSecretTemplateDto } from '../dto/tools-mailbox-secret-template.dto.js';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/get-secret-template')
@Auth('tools.mailbox.get')
export class ToolsGetSecretTemplateMailboxController {
  constructor(private readonly handler: ToolsGetSecretTemplateMailboxHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-secret-template mailbox' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsMailboxSecretTemplateDto,
  })
  async main(@Query() query: ToolsGetSecretTemplateMailboxQueryDto) {
    return await this.handler.main(query.direction, query.provider);
  }
}
