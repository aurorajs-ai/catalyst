/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp } from '@api/graphql';
import { HubFindAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.app.get')
export class HubFindAppResolver {
  constructor(private readonly handler: HubFindAppHandler) {}

  @Query('hubFindApp')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubApp> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
