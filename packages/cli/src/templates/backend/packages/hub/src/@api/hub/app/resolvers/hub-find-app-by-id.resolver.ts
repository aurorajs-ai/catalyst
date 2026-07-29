/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp } from '@api/graphql';
import { HubFindAppByIdHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.app.get')
export class HubFindAppByIdResolver {
  constructor(private readonly handler: HubFindAppByIdHandler) {}

  @Query('hubFindAppById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubApp> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
