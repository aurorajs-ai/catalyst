/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import {
  HubAppAccount,
  HubCreateAppAccountInput,
  HubUpdateAppAccountByIdInput,
  HubUpdateAppsAccountsInput,
} from '@api/graphql';
import { HubAppAccountModel } from '@app/hub/app-account';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class HubSequelizeAppAccountRepository extends SequelizeCatalystRepository<
  HubAppAccountModel,
  HubAppAccount,
  HubCreateAppAccountInput,
  HubUpdateAppAccountByIdInput,
  HubUpdateAppsAccountsInput
> {
  constructor(
    @InjectModel(HubAppAccountModel)
    public readonly repository: typeof HubAppAccountModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
