/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureFindRelationHostDialogByIdHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.get')
export class FixtureFindRelationHostDialogByIdResolver {
  constructor(private readonly handler: FixtureFindRelationHostDialogByIdHandler) {}

  @Query('fixtureFindRelationHostDialogById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureRelationHostDialog> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
