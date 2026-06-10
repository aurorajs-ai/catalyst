/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp } from '@api/graphql';
import { HubGetAppsHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
// Re-apply after regen — bare @Auth() was replaced with the scoped permission.
@Auth('hub.dashboard.access')
export class HubGetAppsResolver {
  constructor(private readonly handler: HubGetAppsHandler) {}

  @Query('hubGetApps')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubApp[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
