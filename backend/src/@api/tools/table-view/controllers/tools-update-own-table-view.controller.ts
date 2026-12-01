/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableViewDto, ToolsUpdateOwnTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsUpdateOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/update-own')
@Auth()
export class ToolsUpdateOwnTableViewController {
  constructor(private readonly handler: ToolsUpdateOwnTableViewHandler) {}

  // Authenticated only: ownership and the list's read permission are checked inside the handler.
  @Put()
  @ApiOperation({ summary: 'update-own table-view' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsTableViewDto,
  })
  async main(
    @Body() payload: ToolsUpdateOwnTableViewDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
