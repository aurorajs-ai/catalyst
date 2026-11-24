/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonAdministrativeAreaLevel2 } from '@api/graphql.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdHandler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.administrativeAreaLevel2.delete')
export class CommonDeleteAdministrativeAreaLevel2ByIdResolver {
  constructor(private readonly handler: CommonDeleteAdministrativeAreaLevel2ByIdHandler) {}

  @Mutation('commonDeleteAdministrativeAreaLevel2ById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
