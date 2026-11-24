/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsFindMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/find')
@Auth('tools.mailbox.get')
export class ToolsFindMailboxController {
  constructor(private readonly handler: ToolsFindMailboxHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find mailbox according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsMailboxDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
