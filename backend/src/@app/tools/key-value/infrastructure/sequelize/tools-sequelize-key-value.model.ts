/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'ToolsKeyValue',
  tableName: 'tools_key_value',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['key'],
      unique: true,
    },
  ],
})
export class ToolsKeyValueModel extends Model<ToolsKeyValueModel> {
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
    field: 'key',
    allowNull: false,
    type: DataTypes.STRING(64),
  })
  key: string;

  @Column({
    field: 'type',
    allowNull: false,
    type: DataTypes.ENUM(
      'ARRAY',
      'BOOLEAN',
      'DATE',
      'NUMBER',
      'OBJECT',
      'SECRET',
      'STRING',
      'TIME',
      'TIMESTAMP',
    ),
  })
  type: string;

  @Column({
    field: 'value',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  value: string;

  @Column({
    field: 'is_cached',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  })
  isCached: boolean;

  @Column({
    field: 'is_active',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  })
  isActive: boolean;

  @Column({
    field: 'description',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  description: string;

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
