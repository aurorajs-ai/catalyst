/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureCreateRelationHostDialogInput } from '@api/graphql.js';
import { FixtureCreateRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostDialog.create')
export class FixtureCreateRelationHostDialogsResolver {
  constructor(private readonly handler: FixtureCreateRelationHostDialogsHandler) {}

  @Mutation('fixtureCreateRelationHostDialogs')
  async main(
    @Args('payload') payload: FixtureCreateRelationHostDialogInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
