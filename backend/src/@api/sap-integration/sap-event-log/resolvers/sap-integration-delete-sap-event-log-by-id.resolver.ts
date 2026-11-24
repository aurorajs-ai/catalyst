/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationDeleteSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapEventLog.delete')
export class SapIntegrationDeleteSapEventLogByIdResolver {
  constructor(private readonly handler: SapIntegrationDeleteSapEventLogByIdHandler) {}

  @Mutation('sapIntegrationDeleteSapEventLogById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapEventLog> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
