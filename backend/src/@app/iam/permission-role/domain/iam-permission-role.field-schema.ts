/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamPermissionRole, derived from blueprint/iam/permission-role.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamPermissionRoleFieldSchema: FieldSchema[] = [
  {
    name: 'permissionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'permission',
    type: 'relation',
    cardinality: 'one',
    target: () => IamPermissionFieldSchema,
  },
  {
    name: 'roleId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'role',
    type: 'relation',
    cardinality: 'one',
    target: () => IamRoleFieldSchema,
  },
];
