/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureRelationHostDialog,
  FixtureUpdateRelationHostDialogByIdInput,
} from '@api/graphql.js';
import { FixtureUpdateRelationHostDialogByIdHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.update')
export class FixtureUpdateRelationHostDialogByIdResolver {
  constructor(private readonly handler: FixtureUpdateRelationHostDialogByIdHandler) {}

  @Mutation('fixtureUpdateRelationHostDialogById')
  async main(
    @Args('payload') payload: FixtureUpdateRelationHostDialogByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostDialog> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
