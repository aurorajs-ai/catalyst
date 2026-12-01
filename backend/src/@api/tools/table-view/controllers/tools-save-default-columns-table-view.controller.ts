/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSaveDefaultColumnsDto, ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsSaveDefaultColumnsTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/save-default-columns')
@Auth()
export class ToolsSaveDefaultColumnsTableViewController {
  constructor(private readonly handler: ToolsSaveDefaultColumnsTableViewHandler) {}

  // Authenticated only: the default view belongs to the account of the token and the list's read
  // permission is derived from the tableId inside the handler.
  @Put()
  @ApiOperation({ summary: 'save-default-columns table-view' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsTableViewDto,
  })
  async main(
    @Body() payload: ToolsSaveDefaultColumnsDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
