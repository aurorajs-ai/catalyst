/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureMinRelationHostDialogHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.get')
export class FixtureMinRelationHostDialogResolver {
  constructor(private readonly handler: FixtureMinRelationHostDialogHandler) {}

  @Query('fixtureMinRelationHostDialog')
  async main(
    @Args('field') field: string,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
