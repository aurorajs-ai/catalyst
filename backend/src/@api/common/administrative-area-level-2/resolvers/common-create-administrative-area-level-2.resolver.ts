/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2,
  CommonCreateAdministrativeAreaLevel2Input,
} from '@api/graphql.js';
import { CommonCreateAdministrativeAreaLevel2Handler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel2.create')
export class CommonCreateAdministrativeAreaLevel2Resolver {
  constructor(private readonly handler: CommonCreateAdministrativeAreaLevel2Handler) {}

  @Mutation('commonCreateAdministrativeAreaLevel2')
  async main(
    @Args('payload') payload: CommonCreateAdministrativeAreaLevel2Input,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
