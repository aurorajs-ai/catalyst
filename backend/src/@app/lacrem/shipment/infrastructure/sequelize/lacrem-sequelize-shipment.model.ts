/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Table({
  modelName: 'LacremShipment',
  tableName: 'lacrem_shipment',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['executed_at'],
      unique: false,
    },
    {
      fields: ['status'],
      unique: false,
    },
  ],
})
export class LacremShipmentModel extends Model<LacremShipmentModel> {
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
    field: 'executed_at',
    allowNull: false,
    type: DataTypes.DATE,
  })
  executedAt: string;

  @Column({
    field: 'status',
    allowNull: false,
    type: DataTypes.ENUM('SUCCESS', 'FAIL'),
  })
  status: string;

  @Column({
    field: 'attempt_number',
    allowNull: false,
    type: DataTypes.INTEGER,
    defaultValue: 1,
  })
  attemptNumber: number;

  @Column({
    field: 'payload',
    allowNull: true,
    type: DataTypes.JSON,
  })
  payload: any;

  @Column({
    field: 'response',
    allowNull: true,
    type: DataTypes.TEXT,
  })
  response: string;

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
