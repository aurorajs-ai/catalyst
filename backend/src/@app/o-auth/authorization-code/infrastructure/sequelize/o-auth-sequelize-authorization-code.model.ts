/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthClientModel } from '@app/o-auth/client';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'OAuthAuthorizationCode',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['rowId'],
      unique: true,
    },
    {
      fields: ['code'],
      unique: true,
    },
    {
      fields: ['clientId'],
      unique: false,
    },
    {
      fields: ['accountId'],
      unique: false,
    },
    {
      fields: ['expiresAt'],
      unique: false,
      name: 'o_auth_auth_code_expires_at',
    },
  ],
})
export class OAuthAuthorizationCodeModel extends Model<OAuthAuthorizationCodeModel> {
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

  @Column({
    field: 'code',
    allowNull: false,
    type: DataTypes.STRING(64),
  })
  code: string;

  @ForeignKey(() => OAuthClientModel)
  @Column({
    field: 'clientId',
    allowNull: false,
    type: DataTypes.UUID,
  })
  clientId: string;

  @BelongsTo(() => OAuthClientModel, {
    constraints: false,
    foreignKey: 'clientId',
  })
  client: OAuthClientModel;

  @Column({
    field: 'accountId',
    allowNull: false,
    type: DataTypes.UUID,
  })
  accountId: string;

  @Column({
    field: 'redirectUri',
    allowNull: false,
    type: DataTypes.STRING(2046),
  })
  redirectUri: string;

  @Column({
    field: 'scopes',
    allowNull: true,
    type: DataTypes.JSON,
  })
  scopes: any;

  @Column({
    field: 'codeChallenge',
    allowNull: true,
    type: DataTypes.STRING(128),
  })
  codeChallenge: string;

  @Column({
    field: 'codeChallengeMethod',
    allowNull: true,
    type: DataTypes.STRING(16),
  })
  codeChallengeMethod: string;

  @Column({
    field: 'expiresAt',
    allowNull: false,
    type: DataTypes.DATE,
  })
  expiresAt: string;

  @Column({
    field: 'isUsed',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isUsed: boolean;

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
