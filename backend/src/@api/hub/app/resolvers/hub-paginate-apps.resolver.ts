/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { HubPaginateAppsHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.app.get')
export class HubPaginateAppsResolver {
  constructor(private readonly handler: HubPaginateAppsHandler) {}

  @Query('hubPaginateApps')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
