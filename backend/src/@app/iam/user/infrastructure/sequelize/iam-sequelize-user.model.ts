/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamAccountModel } from '@app/iam/account';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'IamUser',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['rowId'],
      unique: true,
    },
  ],
})
export class IamUserModel extends Model<IamUserModel> {
  @Column({
    field: 'id',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  id: string;

  @Column({
    field: 'rowId',
    autoIncrement: true,
    allowNull: false,
    type: DataTypes.BIGINT,
  })
  rowId: number;

  @ForeignKey(() => IamAccountModel)
  @Column({
    field: 'accountId',
    allowNull: false,
    type: DataTypes.UUID,
  })
  accountId: string;

  @BelongsTo(() => IamAccountModel, {
    foreignKey: 'accountId',
  })
  account: IamAccountModel;

  @Column({
    field: 'name',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  name: string;

  @Column({
    field: 'surname',
    allowNull: true,
    type: DataTypes.STRING(255),
  })
  surname: string;

  @Column({
    field: 'avatar',
    allowNull: true,
    type: DataTypes.STRING(255),
  })
  avatar: string;

  @Column({
    field: 'mobile',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  mobile: string;

  @Column({
    field: 'langId',
    allowNull: true,
    type: DataTypes.UUID,
  })
  langId: string;

  @Column({
    field: 'password',
    allowNull: false,
    type: DataTypes.STRING(undefined),
  })
  password: string;

  @Column({
    field: 'isTwoFactorAuthenticationEnabled',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isTwoFactorAuthenticationEnabled: boolean;

  @Column({
    field: 'twoFactorAuthenticationSecret',
    allowNull: true,
    type: DataTypes.STRING(32),
  })
  twoFactorAuthenticationSecret: string;

  @Column({
    field: 'rememberToken',
    allowNull: true,
    type: DataTypes.STRING(255),
  })
  rememberToken: string;

  @Column({
    field: 'meta',
    allowNull: true,
    type: DataTypes.JSONB,
  })
  meta: any;

  @Column({
    field: 'createdAt',
    allowNull: true,
    type: DataTypes.DATE,
  })
  createdAt: string;

  @Column({
    field: 'updatedAt',
    allowNull: true,
    type: DataTypes.DATE,
  })
  updatedAt: string;

  @Column({
    field: 'deletedAt',
    allowNull: true,
    type: DataTypes.DATE,
  })
  deletedAt: string;
}
