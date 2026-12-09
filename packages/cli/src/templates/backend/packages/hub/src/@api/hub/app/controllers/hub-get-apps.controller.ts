/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - @CurrentAccount() param: feeds the per-app permission filter (H2.5).
 */
import { IamAccount } from '@api/graphql.js';
import { HubAppDto } from '@api/hub/app/index.js';
import { HubGetAppsHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/apps/get')
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
// Re-apply after regen — bare @Auth() was replaced with the scoped permission.
@Auth('hub.launchpad.access')
export class HubGetAppsController {
  constructor(private readonly handler: HubGetAppsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get apps according to query' })
  @ApiOkResponse({ description: 'The records has been found successfully.', type: [HubAppDto] })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @CurrentAccount() currentAccount?: IamAccount,
  ) {
    // The handler expects Pick<IamAccount, 'dPermissions'>; a full IamAccount
    // is structurally assignable to it, so no assertion is needed.
    return await this.handler.main(queryStatement, constraint, { timezone }, currentAccount);
  }
}
