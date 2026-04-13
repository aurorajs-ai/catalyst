/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthAccessTokenModel } from '@app/o-auth/access-token';
import { OAuthApplicationModel } from '@app/o-auth/application';
import { OAuthApplicationClientModel } from '@app/o-auth/application-client';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsToMany, Column, HasMany, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'OAuthClient',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['rowId'],
      unique: true,
    },
  ],
})
export class OAuthClientModel extends Model<OAuthClientModel> {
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
    field: 'grantType',
    allowNull: false,
    type: DataTypes.ENUM('AUTHORIZATION_CODE', 'CLIENT_CREDENTIALS', 'PASSWORD', 'REFRESH_TOKEN'),
  })
  grantType: string;

  @Column({
    field: 'name',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  name: string;

  @Column({
    field: 'secret',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  secret: string;

  @Column({
    field: 'authUrl',
    allowNull: true,
    type: DataTypes.STRING(2046),
  })
  authUrl: string;

  @Column({
    field: 'redirect',
    allowNull: true,
    type: DataTypes.STRING(2046),
  })
  redirect: string;

  @Column({
    field: 'scopeOptions',
    allowNull: true,
    type: DataTypes.JSON,
  })
  scopeOptions: any;

  @Column({
    field: 'accessTokenLifetimeSeconds',
    allowNull: true,
    type: DataTypes.INTEGER,
  })
  accessTokenLifetimeSeconds: number;

  @Column({
    field: 'refreshTokenLifetimeSeconds',
    allowNull: true,
    type: DataTypes.INTEGER,
  })
  refreshTokenLifetimeSeconds: number;

  @Column({
    field: 'isActive',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isActive: boolean;

  @Column({
    field: 'isMaster',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isMaster: boolean;

  @BelongsToMany(() => OAuthApplicationModel, {
    through: () => OAuthApplicationClientModel,
    uniqueKey: 'Uq01OAuthApplicationClient',
    constraints: false,
  })
  applications: OAuthApplicationModel[];

  @HasMany(() => OAuthAccessTokenModel, {
    constraints: false,
  })
  accessTokens: OAuthAccessTokenModel[];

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
