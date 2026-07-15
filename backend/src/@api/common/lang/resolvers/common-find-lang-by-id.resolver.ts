/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonLang } from '@api/graphql';
import { CommonFindLangByIdHandler } from '@app/common/lang';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.get')
export class CommonFindLangByIdResolver {
  constructor(private readonly handler: CommonFindLangByIdHandler) {}

  @Query('commonFindLangById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<CommonLang> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
