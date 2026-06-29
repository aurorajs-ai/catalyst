/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'ToolsProcedure',
  tableName: 'tools_procedure',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      name: 'tools_procedure_name_version_unique',
      fields: ['name', 'version'],
      unique: true,
    },
  ],
})
export class ToolsProcedureModel extends Model<ToolsProcedureModel> {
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
    field: 'type',
    allowNull: false,
    type: DataTypes.ENUM('FUNCTION', 'PROCEDURE', 'TRIGGER'),
  })
  type: string;

  @Column({
    field: 'version',
    allowNull: false,
    type: DataTypes.INTEGER,
  })
  version: number;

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
    field: 'is_updated',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isUpdated: boolean;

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
    field: 'sort',
    allowNull: true,
    type: DataTypes.SMALLINT,
  })
  sort: number;

  @Column({
    field: 'hash',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  hash: string;

  @Column({
    field: 'executed_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  executedAt: string;

  @Column({
    field: 'checked_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  checkedAt: string;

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
