/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationUpdateSapEventLogByIdInput } from '@api/graphql';
import { SapIntegrationSequelizeSapEventLogRepository } from '@app/sap-integration/sap-event-log';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapEventLogByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapEventLogRepository) {}

  async main(
    payload: SapIntegrationUpdateSapEventLogByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
