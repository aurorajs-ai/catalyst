/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 */
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for DashboardLayout, derived from blueprint/dashboard/layout.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const DashboardLayoutFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'roleId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'role',
    type: 'relation',
    cardinality: 'one',
    target: () => IamRoleFieldSchema,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'items',
    type: 'relation',
    cardinality: 'many',
    target: () => DashboardLayoutItemFieldSchema,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
