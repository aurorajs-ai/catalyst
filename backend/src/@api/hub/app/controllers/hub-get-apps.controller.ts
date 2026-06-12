/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - @CurrentAccount() param: feeds the per-app permission filter (H2.5).
 */
import { IamAccount } from '@api/graphql';
import { HubAppDto } from '@api/hub/app';
import { HubGetAppsHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @CurrentAccount() currentAccount?: IamAccount,
  ) {
    // Narrow IamAccount.dPermissions (typed JSON) to the LaunchpadCaller slice the handler expects.
    // IamAccount always carries dPermissions at runtime; the cast is safe and avoids double-cast via `as unknown as`.
    return await this.handler.main(
      queryStatement,
      constraint,
      { timezone },
      currentAccount as { dPermissions?: { all?: string[] } },
    );
  }
}
