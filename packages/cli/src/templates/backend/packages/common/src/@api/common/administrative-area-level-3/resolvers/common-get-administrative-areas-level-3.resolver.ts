/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonGetAdministrativeAreasLevel3Handler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel3.get')
export class CommonGetAdministrativeAreasLevel3Resolver {
  constructor(private readonly handler: CommonGetAdministrativeAreasLevel3Handler) {}

  @Query('commonGetAdministrativeAreasLevel3')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<CommonAdministrativeAreaLevel3[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
