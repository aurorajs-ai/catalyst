/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel1Input } from '@api/graphql.js';
import { CommonCreateAdministrativeAreasLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel1.create')
export class CommonCreateAdministrativeAreasLevel1Resolver {
  constructor(private readonly handler: CommonCreateAdministrativeAreasLevel1Handler) {}

  @Mutation('commonCreateAdministrativeAreasLevel1')
  async main(
    @Args('payload') payload: CommonCreateAdministrativeAreaLevel1Input[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
