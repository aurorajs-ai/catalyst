/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - @CurrentAccount() param: feeds the per-app permission filter (H2.5).
 */
import { HubApp, IamAccount } from '@api/graphql.js';
import { HubGetAppsHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
// Re-apply after regen — bare @Auth() was replaced with the scoped permission.
@Auth('hub.launchpad.access')
export class HubGetAppsResolver {
  constructor(private readonly handler: HubGetAppsHandler) {}

  @Query('hubGetApps')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @CurrentAccount() currentAccount?: IamAccount,
  ): Promise<HubApp[]> {
    // The handler expects Pick<IamAccount, 'dPermissions'>; a full IamAccount
    // is structurally assignable to it, so no assertion is needed.
    return await this.handler.main(queryStatement, constraint, { timezone }, currentAccount);
  }
}
