/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateAdministrativeAreasLevel3Handler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel3.get')
export class CommonPaginateAdministrativeAreasLevel3Resolver {
  constructor(private readonly handler: CommonPaginateAdministrativeAreasLevel3Handler) {}

  @Query('commonPaginateAdministrativeAreasLevel3')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
