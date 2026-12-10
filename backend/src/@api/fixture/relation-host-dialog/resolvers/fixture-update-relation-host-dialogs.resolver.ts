/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog, FixtureUpdateRelationHostDialogsInput } from '@api/graphql.js';
import { FixtureUpdateRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.update')
export class FixtureUpdateRelationHostDialogsResolver {
  constructor(private readonly handler: FixtureUpdateRelationHostDialogsHandler) {}

  @Mutation('fixtureUpdateRelationHostDialogs')
  async main(
    @Args('payload') payload: FixtureUpdateRelationHostDialogsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostDialog[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
