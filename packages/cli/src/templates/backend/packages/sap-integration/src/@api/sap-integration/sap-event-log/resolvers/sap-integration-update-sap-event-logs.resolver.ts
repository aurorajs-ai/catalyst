/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog, SapIntegrationUpdateSapEventLogsInput } from '@api/graphql.js';
import { SapIntegrationUpdateSapEventLogsHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.update')
export class SapIntegrationUpdateSapEventLogsResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapEventLogsHandler) {}

  @Mutation('sapIntegrationUpdateSapEventLogs')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapEventLogsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
