/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonLang } from '@api/graphql';
import { CommonGetLangsHandler } from '@app/common/lang';
import { Auth } from '@aurora/decorators';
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
