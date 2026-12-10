/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureCreateRelationHostDialogInput, FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureCreateRelationHostDialogHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.create')
export class FixtureCreateRelationHostDialogResolver {
  constructor(private readonly handler: FixtureCreateRelationHostDialogHandler) {}

  @Mutation('fixtureCreateRelationHostDialog')
  async main(
    @Args('payload') payload: FixtureCreateRelationHostDialogInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostDialog> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
