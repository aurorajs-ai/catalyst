/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonCreateLangInput, CommonLang } from '@api/graphql.js';
import { CommonCreateLangHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.create')
export class CommonCreateLangResolver {
  constructor(private readonly handler: CommonCreateLangHandler) {}

  @Mutation('commonCreateLang')
  async main(
    @Args('payload') payload: CommonCreateLangInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonLang> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
