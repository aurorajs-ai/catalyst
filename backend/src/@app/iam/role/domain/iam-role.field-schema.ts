/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamRole, derived from blueprint/iam/role.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamRoleFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'defaultRedirection',
    type: 'varchar',
    nullable: true,
    maxLength: 2046,
  },
  {
    name: 'hasHiddenVerticalNavigation',
    type: 'boolean',
    nullable: true,
  },
  {
    name: 'isMaster',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'permissions',
    type: 'relation',
    cardinality: 'many',
    target: () => IamPermissionFieldSchema,
  },
  {
    name: 'accounts',
    type: 'relation',
    cardinality: 'many',
    target: () => IamAccountFieldSchema,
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
