/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'SapIntegrationSapSyncState',
  tableName: 'sap_integration_sap_sync_state',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['connection_id'],
      unique: false,
    },
    {
      fields: ['entity_type'],
      unique: false,
    },
  ],
})
export class SapIntegrationSapSyncStateModel extends Model<SapIntegrationSapSyncStateModel> {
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
    field: 'connection_id',
    allowNull: true,
    type: DataTypes.STRING(64),
  })
  connectionId: string;

  @Column({
    field: 'entity_type',
    allowNull: false,
    type: DataTypes.STRING(128),
  })
  entityType: string;

  @Column({
    field: 'last_sync_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  lastSyncAt: string;

  @Column({
    field: 'processed_count',
    allowNull: false,
    type: DataTypes.INTEGER,
    defaultValue: 0,
  })
  processedCount: number;

  @Column({
    field: 'failed_count',
    allowNull: false,
    type: DataTypes.INTEGER,
    defaultValue: 0,
  })
  failedCount: number;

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
