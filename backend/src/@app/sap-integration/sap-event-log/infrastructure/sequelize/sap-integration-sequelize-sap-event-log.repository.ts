/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import {
  SapIntegrationCreateSapEventLogInput,
  SapIntegrationSapEventLog,
  SapIntegrationUpdateSapEventLogByIdInput,
  SapIntegrationUpdateSapEventLogsInput,
} from '@api/graphql';
import { SapIntegrationSapEventLogModel } from '@app/sap-integration/sap-event-log';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SapIntegrationSequelizeSapEventLogRepository extends SequelizeCatalystRepository<
  SapIntegrationSapEventLogModel,
  SapIntegrationSapEventLog,
  SapIntegrationCreateSapEventLogInput,
  SapIntegrationUpdateSapEventLogByIdInput,
  SapIntegrationUpdateSapEventLogsInput
> {
  constructor(
    @InjectModel(SapIntegrationSapEventLogModel)
    public readonly repository: typeof SapIntegrationSapEventLogModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
