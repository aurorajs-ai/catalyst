/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonCreateLangInput } from '@api/graphql';
import { CommonCreateLangsHandler } from '@app/common/lang';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.create')
export class CommonCreateLangsResolver {
  constructor(private readonly handler: CommonCreateLangsHandler) {}

  @Mutation('commonCreateLangs')
  async main(
    @Args('payload') payload: CommonCreateLangInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
