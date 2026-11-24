/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCreateCustomFieldParentInput } from '@api/graphql.js';
import { FixtureCreateCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldParent.create')
export class FixtureCreateCustomFieldParentsResolver {
  constructor(private readonly handler: FixtureCreateCustomFieldParentsHandler) {}

  @Mutation('fixtureCreateCustomFieldParents')
  async main(
    @Args('payload') payload: FixtureCreateCustomFieldParentInput[],
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
