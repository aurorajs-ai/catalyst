/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationCreateSapPullSourceInput,
  SapIntegrationSapPullSource,
} from '@api/graphql.js';
import { SapIntegrationCreateSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullSource.create')
export class SapIntegrationCreateSapPullSourceResolver {
  constructor(private readonly handler: SapIntegrationCreateSapPullSourceHandler) {}

  @Mutation('sapIntegrationCreateSapPullSource')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapPullSourceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapPullSource> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
