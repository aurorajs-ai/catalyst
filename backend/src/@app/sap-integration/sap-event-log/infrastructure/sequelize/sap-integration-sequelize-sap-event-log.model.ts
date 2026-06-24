/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'SapIntegrationSapEventLog',
  tableName: 'sap_integration_sap_event_log',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['event_id'],
      unique: true,
    },
    {
      fields: ['status'],
    },
  ],
})
export class SapIntegrationSapEventLogModel extends Model<SapIntegrationSapEventLogModel> {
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
    field: 'event_id',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  eventId: string;

  @Column({
    field: 'type',
    allowNull: false,
    type: DataTypes.STRING(255),
  })
  type: string;

  @Column({
    field: 'time',
    allowNull: false,
    type: DataTypes.DATE,
  })
  time: string;

  @Column({
    field: 'source',
    allowNull: false,
    type: DataTypes.STRING(510),
  })
  source: string;

  @Column({
    field: 'payload',
    allowNull: true,
    type: DataTypes.JSON,
  })
  payload: any;

  @Column({
    field: 'status',
    allowNull: false,
    type: DataTypes.ENUM('RECEIVED', 'PROCESSED', 'DEAD_LETTERED'),
    defaultValue: 'RECEIVED',
  })
  status: string;

  @Column({
    field: 'attempts',
    allowNull: false,
    type: DataTypes.INTEGER,
    defaultValue: 0,
  })
  attempts: number;

  @Column({
    field: 'last_attempt_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  lastAttemptAt: string;

  @Column({
    field: 'connection_id',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  connectionId: string;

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
