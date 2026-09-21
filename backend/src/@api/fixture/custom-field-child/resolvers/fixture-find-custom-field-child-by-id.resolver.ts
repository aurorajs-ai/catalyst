/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
  ): Promise<FixtureCustomFieldChild> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
