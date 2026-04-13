/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamAccount, derived from cliter/iam/account.aurora.yaml.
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
  },
  {
    name: 'dPermissions',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'dTenants',
    type: 'array',
    nullable: false,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'createdAt',
    type: 'timestamp',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'timestamp',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'timestamp',
    nullable: true,
  },
];
