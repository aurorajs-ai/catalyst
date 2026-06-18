/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import { DashboardLayoutModel } from '@app/dashboard/layout';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'DashboardLayoutItem',
  tableName: 'dashboard_layout_item',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['layout_id'],
      unique: false,
      name: 'dashboard_layout_item_layout_id',
    },
  ],
})
export class DashboardLayoutItemModel extends Model<DashboardLayoutItemModel> {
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

  @ForeignKey(() => DashboardLayoutModel)
  @Column({
    field: 'layout_id',
    allowNull: false,
    type: DataTypes.UUID,
  })
  layoutId: string;

  @BelongsTo(() => DashboardLayoutModel, {
    foreignKey: 'layout_id',
  })
  layout: DashboardLayoutModel;

  @Column({
    field: 'widget_id',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  widgetId: string;

  @Column({
    field: 'x',
    allowNull: false,
    type: DataTypes.SMALLINT,
  })
  x: number;

  @Column({
    field: 'y',
    allowNull: false,
    type: DataTypes.SMALLINT,
  })
  y: number;

  @Column({
    field: 'cols',
    allowNull: false,
    type: DataTypes.SMALLINT,
  })
  cols: number;

  @Column({
    field: 'rows',
    allowNull: false,
    type: DataTypes.SMALLINT,
  })
  rows: number;

  @Column({
    field: 'sort',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  sort: number;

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
