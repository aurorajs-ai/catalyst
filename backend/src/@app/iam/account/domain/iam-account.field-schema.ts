/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamAccount, derived from blueprint/iam/account.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamAccountFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['USER', 'SERVICE'],
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'email',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'username',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'clientId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'client',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthClientFieldSchema,
  },
  {
    name: 'tags',
    type: 'array',
    nullable: true,
  },
  {
    name: 'scopes',
    type: 'array',
    nullable: true,
  },
  {
    name: 'dApplicationCodes',
    type: 'array',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'dPermissions',
    type: 'jsonb',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'dTenants',
    type: 'array',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'dAncestorTenants',
    type: 'array',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'hasAddChildTenants',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'roles',
    type: 'relation',
    cardinality: 'many',
    target: () => IamRoleFieldSchema,
  },
  {
    name: 'tenants',
    type: 'relation',
    cardinality: 'many',
    target: () => IamTenantFieldSchema,
  },
  {
    name: 'user',
    type: 'relation',
    cardinality: 'one',
    target: () => IamUserFieldSchema,
  },
  {
    name: 'managedBy',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
    readOnly: true,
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
