/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsCreateOwnTableViewDto, ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsCreateOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/create-own')
@Auth()
export class ToolsCreateOwnTableViewController {
  constructor(private readonly handler: ToolsCreateOwnTableViewHandler) {}

  // Authenticated only: the owner is the account of the token and the list's read permission is
  // derived from the tableId inside the handler.
  @Post()
  @ApiOperation({ summary: 'create-own table-view' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsTableViewDto,
  })
  async main(
    @Body() payload: ToolsCreateOwnTableViewDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
