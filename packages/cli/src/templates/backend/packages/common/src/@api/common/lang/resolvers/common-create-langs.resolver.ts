/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonCreateLangInput } from '@api/graphql.js';
import { CommonCreateLangsHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
