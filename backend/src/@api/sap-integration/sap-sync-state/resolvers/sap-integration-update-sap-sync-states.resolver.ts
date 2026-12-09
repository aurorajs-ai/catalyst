/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStatesInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapSyncStatesHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.update')
export class SapIntegrationUpdateSapSyncStatesResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncStatesHandler) {}

  @Mutation('sapIntegrationUpdateSapSyncStates')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncStatesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncState[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
