/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'ToolsMigration',
  tableName: 'tools_migration',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      name: 'tools_migration_name_unique',
      fields: ['name'],
      unique: true,
    },
  ],
})
export class ToolsMigrationModel extends Model<ToolsMigrationModel> {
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
    field: 'name',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  name: string;

  @Column({
    field: 'is_active',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isActive: boolean;

  @Column({
    field: 'is_executed',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isExecuted: boolean;

  @Column({
    field: 'up_script',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  upScript: string;

  @Column({
    field: 'down_script',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  downScript: string;

  @Column({
    field: 'execution_order',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  executionOrder: number;

  @Column({
    field: 'executed_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  executedAt: string;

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
