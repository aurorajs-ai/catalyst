/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCreateCustomFieldParentInput, FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureCreateCustomFieldParentHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldParent.create')
export class FixtureCreateCustomFieldParentResolver {
  constructor(private readonly handler: FixtureCreateCustomFieldParentHandler) {}

  @Mutation('fixtureCreateCustomFieldParent')
  async main(
    @Args('payload') payload: FixtureCreateCustomFieldParentInput,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<FixtureCustomFieldParent> {
    return await this.handler.main(payload, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
