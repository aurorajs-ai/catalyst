/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import {
  CommonAdministrativeAreaLevel1,
  CommonUpdateAdministrativeAreaLevel1ByIdInput,
} from '@api/graphql.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdHandler } from '@app/common/administrative-area-level-1/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel1.update')
export class CommonUpdateAdministrativeAreaLevel1ByIdResolver {
  constructor(private readonly handler: CommonUpdateAdministrativeAreaLevel1ByIdHandler) {}

  @Mutation('commonUpdateAdministrativeAreaLevel1ById')
  async main(
    @Args('payload') payload: CommonUpdateAdministrativeAreaLevel1ByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
