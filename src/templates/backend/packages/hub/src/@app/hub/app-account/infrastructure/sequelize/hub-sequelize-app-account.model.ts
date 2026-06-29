/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppModel } from '@app/hub/app';
import { IamAccountModel } from '@app/iam/account';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'HubAppAccount',
  tableName: 'hub_app_account',
  freezeTableName: true,
  timestamps: false,
})
export class HubAppAccountModel extends Model<HubAppAccountModel> {
  @ForeignKey(() => HubAppModel)
  @Column({
    field: 'app_id',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  appId: string;

  @BelongsTo(() => HubAppModel, {
    constraints: false,
    foreignKey: 'app_id',
  })
  app: HubAppModel;

  @ForeignKey(() => IamAccountModel)
  @Column({
    field: 'account_id',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  accountId: string;

  @BelongsTo(() => IamAccountModel, {
    constraints: false,
    foreignKey: 'account_id',
  })
  account: IamAccountModel;

  @Column({
    field: 'is_favorite',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isFavorite: boolean;

  @Column({
    field: 'x',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  x: number;

  @Column({
    field: 'y',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  y: number;
}
