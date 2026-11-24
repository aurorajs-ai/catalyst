/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsFindMailboxByIdHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/find')
@Auth('tools.mailbox.get')
export class ToolsFindMailboxByIdController {
  constructor(private readonly handler: ToolsFindMailboxByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsMailboxDto,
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
