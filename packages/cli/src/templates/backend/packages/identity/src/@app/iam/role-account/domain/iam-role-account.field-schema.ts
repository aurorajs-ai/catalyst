/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamRoleAccount, derived from blueprint/iam/role-account.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamRoleAccountFieldSchema: FieldSchema[] = [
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
  {
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
];
