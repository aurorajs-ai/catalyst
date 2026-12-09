/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourceByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapPullSourceByIdHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullSource.update')
export class SapIntegrationUpdateSapPullSourceByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapPullSourceByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapPullSourceById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullSourceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapPullSource> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
