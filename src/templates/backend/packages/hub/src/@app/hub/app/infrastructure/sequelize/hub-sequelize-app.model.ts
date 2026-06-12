/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { OAuthApplicationModel } from '@app/o-auth/application';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'HubApp',
  tableName: 'hub_app',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['code'],
      unique: true,
    },
    {
      fields: ['application_id'],
      unique: true,
    },
  ],
})
export class HubAppModel extends Model<HubAppModel> {
  @Column({
    field: 'id',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  id: string;

  @Column({
    field: 'row_id',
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

  @Column({
    field: 'name',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  name: string;

  @Column({
    field: 'description',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  description: string;

  @Column({
    field: 'url',
    allowNull: false,
    type: DataTypes.STRING(2046),
  })
  url: string;

  @Column({
    field: 'icon',
    allowNull: true,
    type: DataTypes.STRING(2046),
  })
  icon: string;

  @Column({
    field: 'color',
    allowNull: true,
    type: DataTypes.STRING(8),
  })
  color: string;

  @Column({
    field: 'sort',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  sort: number;

  @ForeignKey(() => OAuthApplicationModel)
  @Column({
    field: 'application_id',
    allowNull: false,
    type: DataTypes.UUID,
  })
  applicationId: string;

  @BelongsTo(() => OAuthApplicationModel, {
    constraints: false,
    foreignKey: 'application_id',
  })
  application: OAuthApplicationModel;

  @Column({
    field: 'is_active',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  })
  isActive: boolean;

  @Column({
    field: 'created_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  createdAt: string;

  @Column({
    field: 'updated_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  updatedAt: string;

  @Column({
    field: 'deleted_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  deletedAt: string;
}
