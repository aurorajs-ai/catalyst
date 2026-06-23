/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'PartnerPartnerReplica',
  tableName: 'partner_partner_replica',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    {
      fields: ['business_partner'],
      unique: true,
    },
  ],
})
export class PartnerPartnerReplicaModel extends Model<PartnerPartnerReplicaModel> {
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
    field: 'business_partner',
    allowNull: false,
    type: DataTypes.STRING(10),
  })
  businessPartner: string;

  @Column({
    field: 'name',
    allowNull: true,
    type: DataTypes.STRING(255),
  })
  name: string;

  @Column({
    field: 'active',
    allowNull: false,
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  })
  active: boolean;

  @Column({
    field: 'address_city',
    allowNull: true,
    type: DataTypes.STRING(128),
  })
  addressCity: string;

  @Column({
    field: 'address_country',
    allowNull: true,
    type: DataTypes.STRING(3),
  })
  addressCountry: string;

  @Column({
    field: 'synced_at',
    allowNull: true,
    type: DataTypes.DATE,
  })
  syncedAt: string;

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
