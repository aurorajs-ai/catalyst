/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { IamAccountModel } from '@app/iam/account';
import { ReportingReportModel } from '@app/reporting/report';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'ReportingReportFavorite',
  tableName: 'reporting_report_favorite',
  freezeTableName: true,
  timestamps: false,
})
export class ReportingReportFavoriteModel extends Model<ReportingReportFavoriteModel> {
  @ForeignKey(() => ReportingReportModel)
  @Column({
    field: 'report_id',
    primaryKey: true,
    allowNull: false,
    type: DataTypes.UUID,
  })
  reportId: string;

  @BelongsTo(() => ReportingReportModel, {
    constraints: false,
    foreignKey: 'report_id',
  })
  report: ReportingReportModel;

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
    defaultValue: true,
  })
  isFavorite: boolean;
}
