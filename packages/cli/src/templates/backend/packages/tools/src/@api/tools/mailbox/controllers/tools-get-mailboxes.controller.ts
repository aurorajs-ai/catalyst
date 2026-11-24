/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsGetMailboxesHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailboxes/get')
@Auth('tools.mailbox.get')
export class ToolsGetMailboxesController {
  constructor(private readonly handler: ToolsGetMailboxesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get mailboxes according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsMailboxDto],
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
