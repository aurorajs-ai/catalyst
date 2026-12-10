/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureGetRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.get')
export class FixtureGetRelationHostDialogsResolver {
  constructor(private readonly handler: FixtureGetRelationHostDialogsHandler) {}

  @Query('fixtureGetRelationHostDialogs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureRelationHostDialog[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
