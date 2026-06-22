/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationCreateSapEventLogInput, SapIntegrationSapEventLog } from '@api/graphql';
import { SapIntegrationCreateSapEventLogHandler } from '@app/sap-integration/sap-event-log';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.create')
export class SapIntegrationCreateSapEventLogResolver {
  constructor(private readonly handler: SapIntegrationCreateSapEventLogHandler) {}

  @Mutation('sapIntegrationCreateSapEventLog')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapEventLogInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
