/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationCreateSapSyncErrorInput,
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
  SapIntegrationUpdateSapSyncErrorsInput,
} from '@api/graphql';
import { SapIntegrationSapSyncErrorModel } from '@app/sap-integration/sap-sync-error';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SapIntegrationSequelizeSapSyncErrorRepository extends SequelizeCatalystRepository<
  SapIntegrationSapSyncErrorModel,
  SapIntegrationSapSyncError,
  SapIntegrationCreateSapSyncErrorInput,
  SapIntegrationUpdateSapSyncErrorByIdInput,
  SapIntegrationUpdateSapSyncErrorsInput
> {
  constructor(
    @InjectModel(SapIntegrationSapSyncErrorModel)
    public readonly repository: typeof SapIntegrationSapSyncErrorModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
