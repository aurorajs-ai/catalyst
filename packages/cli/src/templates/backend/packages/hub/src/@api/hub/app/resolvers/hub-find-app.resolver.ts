/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubApp } from '@api/graphql.js';
import { HubFindAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
