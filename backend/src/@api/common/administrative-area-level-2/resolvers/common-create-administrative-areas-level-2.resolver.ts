/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel2Input } from '@api/graphql.js';
import { CommonCreateAdministrativeAreasLevel2Handler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel2.create')
export class CommonCreateAdministrativeAreasLevel2Resolver {
  constructor(private readonly handler: CommonCreateAdministrativeAreasLevel2Handler) {}

  @Mutation('commonCreateAdministrativeAreasLevel2')
  async main(
    @Args('payload') payload: CommonCreateAdministrativeAreaLevel2Input[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
