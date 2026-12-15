/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonDeleteLangByIdHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.delete')
export class CommonDeleteLangByIdResolver {
  constructor(private readonly handler: CommonDeleteLangByIdHandler) {}

  @Mutation('commonDeleteLangById')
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
