/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel3ByIdHandler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel3.get')
export class CommonFindAdministrativeAreaLevel3ByIdResolver {
  constructor(private readonly handler: CommonFindAdministrativeAreaLevel3ByIdHandler) {}

  @Query('commonFindAdministrativeAreaLevel3ById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<CommonAdministrativeAreaLevel3> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
