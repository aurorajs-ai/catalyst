/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.get')
export class FixtureFindCustomFieldChildByIdResolver {
  constructor(private readonly handler: FixtureFindCustomFieldChildByIdHandler) {}

  @Query('fixtureFindCustomFieldChildById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<FixtureCustomFieldChild> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
