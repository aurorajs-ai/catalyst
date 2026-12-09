/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonGetLangsHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.get')
export class CommonGetLangsResolver {
  constructor(private readonly handler: CommonGetLangsHandler) {}

  @Query('commonGetLangs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<CommonLang[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
