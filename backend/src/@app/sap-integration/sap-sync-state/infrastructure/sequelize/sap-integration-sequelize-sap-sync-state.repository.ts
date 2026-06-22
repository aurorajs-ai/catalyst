/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import {
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
  SapIntegrationUpdateSapSyncStatesInput,
} from '@api/graphql';
import { SapIntegrationSapSyncStateModel } from '@app/sap-integration/sap-sync-state';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SapIntegrationSequelizeSapSyncStateRepository extends SequelizeCatalystRepository<
  SapIntegrationSapSyncStateModel,
  SapIntegrationSapSyncState,
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationUpdateSapSyncStateByIdInput,
  SapIntegrationUpdateSapSyncStatesInput
> {
  constructor(
    @InjectModel(SapIntegrationSapSyncStateModel)
    public readonly repository: typeof SapIntegrationSapSyncStateModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
