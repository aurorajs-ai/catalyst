/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamRole } from '@api/graphql';
import { IamRoleModel } from '@app/iam/role';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { LiteralObject } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class IamSequelizeRoleRepository extends SequelizeCatalystRepository<IamRoleModel, IamRole> {
  constructor(
    @InjectModel(IamRoleModel)
    public readonly repository: typeof IamRoleModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }

  // hook called after create aggregate
  async createdAggregateHook(
    aggregate: IamRole,
    model: IamRoleModel,
    createOptions: LiteralObject,
  ): Promise<void> {
    // add many to many relation
    if (aggregate?.permissionIds.length > 0) {
      try {
        await model.$add('permissions', aggregate.permissionIds.value, createOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeRoleRepository:', error);
      }
    }
    if (aggregate?.accountIds.length > 0) {
      try {
        await model.$add('accounts', aggregate.accountIds.value, createOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeRoleRepository:', error);
      }
    }
  }

  // hook called after create aggregate
  async updatedByIdAggregateHook(
    aggregate: IamRole,
    model: IamRoleModel,
    updateByIdOptions: LiteralObject,
  ): Promise<void> {
    // set many to many relation
    if (aggregate?.permissionIds.isArray()) {
      try {
        await model.$set('permissions', aggregate.permissionIds.value, updateByIdOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeRoleRepository:', error);
      }
    }
    if (aggregate?.accountIds.isArray()) {
      try {
        await model.$set('accounts', aggregate.accountIds.value, updateByIdOptions);
      } catch (error) {
        console.error('[Error] IamSequelizeRoleRepository:', error);
      }
    }
  }
}
