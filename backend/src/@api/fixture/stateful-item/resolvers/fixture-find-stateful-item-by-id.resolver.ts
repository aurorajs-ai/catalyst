/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureFindStatefulItemByIdHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.get')
export class FixtureFindStatefulItemByIdResolver {
  constructor(private readonly handler: FixtureFindStatefulItemByIdHandler) {}

  @Query('fixtureFindStatefulItemById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureStatefulItem> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
