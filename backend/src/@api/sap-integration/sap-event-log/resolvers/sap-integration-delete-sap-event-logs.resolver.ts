/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql';
import { SapIntegrationDeleteSapEventLogsHandler } from '@app/sap-integration/sap-event-log';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.delete')
export class SapIntegrationDeleteSapEventLogsResolver {
  constructor(private readonly handler: SapIntegrationDeleteSapEventLogsHandler) {}

  @Mutation('sapIntegrationDeleteSapEventLogs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
