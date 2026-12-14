/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for OAuthApplication, derived from blueprint/o-auth/application.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const OAuthApplicationFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'tokenEndpointAuthMethod',
    type: 'enum',
    nullable: false,
    enumOptions: ['NONE', 'CLIENT_SECRET_BASIC'],
  },
  {
    name: 'secret',
    type: 'password',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'clients',
    type: 'relation',
    cardinality: 'many',
    target: () => OAuthClientFieldSchema,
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
