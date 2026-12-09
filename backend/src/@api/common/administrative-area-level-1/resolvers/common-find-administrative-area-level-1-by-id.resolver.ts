/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel1ByIdHandler } from '@app/common/administrative-area-level-1/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel1.get')
export class CommonFindAdministrativeAreaLevel1ByIdResolver {
  constructor(private readonly handler: CommonFindAdministrativeAreaLevel1ByIdHandler) {}

  @Query('commonFindAdministrativeAreaLevel1ById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<CommonAdministrativeAreaLevel1> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
