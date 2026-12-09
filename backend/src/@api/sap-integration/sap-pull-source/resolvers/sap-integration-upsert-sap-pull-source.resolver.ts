/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourceByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpsertSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullSource.upsert')
export class SapIntegrationUpsertSapPullSourceResolver {
  constructor(private readonly handler: SapIntegrationUpsertSapPullSourceHandler) {}

  @Mutation('sapIntegrationUpsertSapPullSource')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullSourceByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapPullSource> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
