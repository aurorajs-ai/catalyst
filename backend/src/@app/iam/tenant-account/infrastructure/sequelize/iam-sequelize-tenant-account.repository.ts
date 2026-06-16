/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import {
  IamCreateTenantAccountInput,
  IamTenantAccount,
  IamUpdateTenantAccountByIdInput,
  IamUpdateTenantsAccountsInput,
} from '@api/graphql';
import { IamTenantAccountModel } from '@app/iam/tenant-account';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class IamSequelizeTenantAccountRepository extends SequelizeCatalystRepository<
  IamTenantAccountModel,
  IamTenantAccount,
  IamCreateTenantAccountInput,
  IamUpdateTenantAccountByIdInput,
  IamUpdateTenantsAccountsInput
> {
  constructor(
    @InjectModel(IamTenantAccountModel)
    public readonly repository: typeof IamTenantAccountModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
