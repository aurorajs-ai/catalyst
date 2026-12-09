/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureGetCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldParent.get')
export class FixtureGetCustomFieldParentsResolver {
  constructor(private readonly handler: FixtureGetCustomFieldParentsHandler) {}

  @Query('fixtureGetCustomFieldParents')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<FixtureCustomFieldParent[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
