/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccountModel } from '@app/iam/account';
import { IamTenantModel } from '@app/iam/tenant';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'IamTenantAccount',
  freezeTableName: true,
  timestamps: false,
})
export class IamTenantAccountModel extends Model<IamTenantAccountModel> {
  @ForeignKey(() => IamTenantModel)
  @Column({
    field: 'tenantId',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  tenantId: string;

  @BelongsTo(() => IamTenantModel, {
    constraints: false,
    foreignKey: 'tenantId',
  })
  tenant: IamTenantModel;

  @ForeignKey(() => IamAccountModel)
  @Column({
    field: 'accountId',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  accountId: string;

  @BelongsTo(() => IamAccountModel, {
    constraints: false,
    foreignKey: 'accountId',
  })
  account: IamAccountModel;
}
