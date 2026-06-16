/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp, HubCreateAppInput, HubUpdateAppByIdInput, HubUpdateAppsInput } from '@api/graphql';
import { HubAppModel } from '@app/hub/app';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class HubSequelizeAppRepository extends SequelizeCatalystRepository<
  HubAppModel,
  HubApp,
  HubCreateAppInput,
  HubUpdateAppByIdInput,
  HubUpdateAppsInput
> {
  constructor(
    @InjectModel(HubAppModel)
    public readonly repository: typeof HubAppModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
