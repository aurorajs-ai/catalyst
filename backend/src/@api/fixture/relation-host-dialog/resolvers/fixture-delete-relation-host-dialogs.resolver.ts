/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureDeleteRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.delete')
export class FixtureDeleteRelationHostDialogsResolver {
  constructor(private readonly handler: FixtureDeleteRelationHostDialogsHandler) {}

  @Mutation('fixtureDeleteRelationHostDialogs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostDialog[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
