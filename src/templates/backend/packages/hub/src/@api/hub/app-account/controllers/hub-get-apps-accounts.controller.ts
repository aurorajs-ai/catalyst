/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account';
import { HubGetAppsAccountsHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/apps-accounts/get')
@Auth('hub.appAccount.get')
export class HubGetAppsAccountsController {
  constructor(private readonly handler: HubGetAppsAccountsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get apps-accounts according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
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
