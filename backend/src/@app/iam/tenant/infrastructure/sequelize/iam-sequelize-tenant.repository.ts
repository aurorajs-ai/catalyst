/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql';
import { IamTenantModel } from '@app/iam/tenant';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { LiteralObject } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class IamSequelizeTenantRepository extends SequelizeCatalystRepository<
  IamTenantModel,
  IamTenant
> {
  constructor(
    @InjectModel(IamTenantModel)
    public readonly repository: typeof IamTenantModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }

  // hook called after create aggregate
  async createdAggregateHook(
    aggregate: IamTenant,
    model: IamTenantModel,
    createOptions: LiteralObject,
  ): Promise<void> {
    // add many to many relation
    if (aggregate?.accountIds.length > 0) {
      try {
        await model.$add('accounts', aggregate.accountIds.value, createOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeTenantRepository:', error);
      }
    }
  }

  // hook called after create aggregate
  async updatedByIdAggregateHook(
    aggregate: IamTenant,
    model: IamTenantModel,
    updateByIdOptions: LiteralObject,
  ): Promise<void> {
    // set many to many relation
    if (aggregate?.accountIds.isArray()) {
      try {
        await model.$set('accounts', aggregate.accountIds.value, updateByIdOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeTenantRepository:', error);
      }
    }
  }
}
