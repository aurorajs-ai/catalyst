/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 *
 * MANUALLY MAINTAINED indexes — re-apply after regen:
 * the PARTIAL UNIQUE index on account_id WHERE role_id IS NULL is hand-added below. It cannot
 * be expressed in the aurora YAML (the field-level `index` property only emits simple
 * unique/index, with no `where` clause), so it lives here. It enforces at-most-one per-user
 * layout per account at the database level, removing the find-or-create TOCTOU in
 * save-my-layout (two concurrent saves would otherwise create two layouts — BR-DASHBOARD-LAYOUT-001,
 * #6). Scoped to role_id IS NULL so the future role-template story is unaffected.
 */
import { DashboardLayoutItemModel } from '@app/dashboard/layout-item';
import { IamAccountModel } from '@app/iam/account';
import { IamRoleModel } from '@app/iam/role';
import { Auditable } from '@aurorajs.dev/core-back';
import { DataTypes } from 'sequelize';
import { BelongsTo, Column, ForeignKey, HasMany, Model, Table } from 'sequelize-typescript';

@Auditable()
@Table({
  modelName: 'DashboardLayout',
  tableName: 'dashboard_layout',
  freezeTableName: true,
  timestamps: false,
  indexes: [
    {
      fields: ['row_id'],
      unique: true,
    },
    // MANUALLY MAINTAINED (#6) — partial unique: at most one per-user layout per account.
    // Closes the find-or-create TOCTOU in save-my-layout. Not YAML-expressible (no `where`).
    {
      name: 'dashboard_layout_account_id_unique',
      fields: ['account_id'],
      unique: true,
      where: {
        role_id: null,
      },
    },
  ],
})
export class DashboardLayoutModel extends Model<DashboardLayoutModel> {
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

  @ForeignKey(() => IamAccountModel)
  @Column({
    field: 'account_id',
    allowNull: true,
    type: DataTypes.UUID,
  })
  accountId: string;

  @BelongsTo(() => IamAccountModel, {
    constraints: false,
    foreignKey: 'account_id',
  })
  account: IamAccountModel;

  @ForeignKey(() => IamRoleModel)
  @Column({
    field: 'role_id',
    allowNull: true,
    type: DataTypes.UUID,
  })
  roleId: string;

  @BelongsTo(() => IamRoleModel, {
    constraints: false,
    foreignKey: 'role_id',
  })
  role: IamRoleModel;

  @Column({
    field: 'name',
    allowNull: true,
    type: DataTypes.STRING(128),
  })
  name: string;

  @HasMany(() => DashboardLayoutItemModel, {
    foreignKey: 'layout_id',
  })
  items: DashboardLayoutItemModel[];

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
