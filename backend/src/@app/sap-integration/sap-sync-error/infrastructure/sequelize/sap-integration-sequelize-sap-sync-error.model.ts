/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'SapIntegrationSapSyncError',
  tableName: 'sap_integration_sap_sync_error',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['source'],
      unique: false,
    },
    {
      fields: ['entity_type'],
      unique: false,
    },
  ],
})
export class SapIntegrationSapSyncErrorModel extends Model<SapIntegrationSapSyncErrorModel> {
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
    field: 'source',
    allowNull: false,
    type: DataTypes.ENUM('EVENT_MESH', 'POLLING'),
  })
  source: string;

  @Column({
    field: 'entity_type',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  entityType: string;

  @Column({
    field: 'entity_key',
    allowNull: true,
    type: DataTypes.STRING(255),
  })
  entityKey: string;

  @Column({
    field: 'stage',
    allowNull: false,
    type: DataTypes.ENUM('FETCH', 'PROJECT'),
  })
  stage: string;

  @Column({
    field: 'error_message',
    allowNull: false,
    type: DataTypes.TEXT,
  })
  errorMessage: string;

  @Column({
    field: 'payload',
    allowNull: true,
    type: DataTypes.JSON,
  })
  payload: any;

  @Column({
    field: 'event_id',
    allowNull: true,
    type: DataTypes.STRING(128),
  })
  eventId: string;

  @Column({
    field: 'connection_id',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  connectionId: string;

  @Column({
    field: 'occurred_at',
    allowNull: false,
    type: DataTypes.DATE,
  })
  occurredAt: string;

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
