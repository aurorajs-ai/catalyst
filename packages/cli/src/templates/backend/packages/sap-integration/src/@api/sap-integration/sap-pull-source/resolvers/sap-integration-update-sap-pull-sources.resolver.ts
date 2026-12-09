/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourcesInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapPullSourcesHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullSource.update')
export class SapIntegrationUpdateSapPullSourcesResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapPullSourcesHandler) {}

  @Mutation('sapIntegrationUpdateSapPullSources')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapPullSourcesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapPullSource[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
