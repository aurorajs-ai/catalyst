/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { IamAccountModel } from '@app/iam/account';
import { ReportingReportCategoryModel } from '@app/reporting/report-category';
import { ReportingReportFavoriteModel } from '@app/reporting/report-favorite';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, BelongsToMany, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'ReportingReport',
  tableName: 'reporting_report',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['definition_key'],
      unique: false,
    },
    {
      fields: ['category_id'],
      unique: false,
    },
    {
      fields: ['account_id'],
      unique: false,
    },
    {
      fields: ['tenant_id'],
      unique: false,
    },
  ],
})
export class ReportingReportModel extends Model<ReportingReportModel> {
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
    field: 'definition_key',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  definitionKey: string;

  @Column({
    field: 'name',
    allowNull: false,
    type: DataTypes.STRING(256),
  })
  name: string;

  @Column({
    field: 'description',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  description: string;

  @ForeignKey(() => ReportingReportCategoryModel)
  @Column({
    field: 'category_id',
    allowNull: false,
    type: DataTypes.UUID,
  })
  categoryId: string;

  @BelongsTo(() => ReportingReportCategoryModel, {
    foreignKey: 'category_id',
  })
  category: ReportingReportCategoryModel;

  @Column({
    field: 'owner',
    allowNull: true,
    type: DataTypes.STRING(128),
  })
  owner: string;

  @Column({
    field: 'update_frequency',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  updateFrequency: string;

  @Column({
    field: 'selection',
    allowNull: false,
    type: DataTypes.JSON,
  })
  selection: any;

  @Column({
    field: 'is_system',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isSystem: boolean;

  @Column({
    field: 'account_id',
    allowNull: true,
    type: DataTypes.UUID,
  })
  accountId: string;

  @Column({
    field: 'visibility',
    allowNull: false,
    type: DataTypes.STRING(16),
    defaultValue: 'public',
  })
  visibility: string;

  @Column({
    field: 'tenant_id',
    allowNull: true,
    type: DataTypes.UUID,
  })
  tenantId: string;

  @Column({
    field: 'last_run_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  lastRunAt: string;

  @Column({
    field: 'last_row_count',
    allowNull: true,
    type: DataTypes.INTEGER,
  })
  lastRowCount: number;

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

  @BelongsToMany(() => IamAccountModel, {
    through: () => ReportingReportFavoriteModel,
    uniqueKey: 'Uq01ReportingReportFavorite',
    constraints: false,
  })
  favorites: IamAccountModel[];
}
