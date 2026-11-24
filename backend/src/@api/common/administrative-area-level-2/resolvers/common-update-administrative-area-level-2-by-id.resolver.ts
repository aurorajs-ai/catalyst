/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2,
  CommonUpdateAdministrativeAreaLevel2ByIdInput,
} from '@api/graphql.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdHandler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel2.update')
export class CommonUpdateAdministrativeAreaLevel2ByIdResolver {
  constructor(private readonly handler: CommonUpdateAdministrativeAreaLevel2ByIdHandler) {}

  @Mutation('commonUpdateAdministrativeAreaLevel2ById')
  async main(
    @Args('payload') payload: CommonUpdateAdministrativeAreaLevel2ByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
