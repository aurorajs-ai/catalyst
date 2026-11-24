/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for HubApp, derived from blueprint/hub/app.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const HubAppFieldSchema: FieldSchema[] = [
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
    maxLength: 64,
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
    name: 'description',
    type: 'text',
    nullable: true,
  },
  {
    name: 'url',
    type: 'varchar',
    nullable: false,
    maxLength: 2046,
    rules: { minLength: 1 },
  },
  {
    name: 'icon',
    type: 'varchar',
    nullable: true,
    maxLength: 2046,
  },
  {
    name: 'color',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'applicationId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'application',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthApplicationFieldSchema,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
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
  {
    name: 'accounts',
    type: 'relation',
    cardinality: 'many',
    target: () => IamAccountFieldSchema,
  },
];
