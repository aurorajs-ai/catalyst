/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account';
import { HubDeleteAppsAccountsHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/apps-accounts/delete')
@Auth('hub.appAccount.delete')
export class HubDeleteAppsAccountsController {
  constructor(private readonly handler: HubDeleteAppsAccountsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete apps-accounts in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [HubAppAccountDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
