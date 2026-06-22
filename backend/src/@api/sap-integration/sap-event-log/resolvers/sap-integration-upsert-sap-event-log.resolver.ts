/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationSapEventLog, SapIntegrationUpdateSapEventLogByIdInput } from '@api/graphql';
import { SapIntegrationUpsertSapEventLogHandler } from '@app/sap-integration/sap-event-log';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.upsert')
export class SapIntegrationUpsertSapEventLogResolver {
  constructor(private readonly handler: SapIntegrationUpsertSapEventLogHandler) {}

  @Mutation('sapIntegrationUpsertSapEventLog')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapEventLogByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
