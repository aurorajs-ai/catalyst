/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppFieldSchema } from '@app/hub/app/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for HubAppAccount, derived from blueprint/hub/app-account.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const HubAppAccountFieldSchema: FieldSchema[] = [
  {
    name: 'appId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'app',
    type: 'relation',
    cardinality: 'one',
    target: () => HubAppFieldSchema,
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
  {
    name: 'isFavorite',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'x',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'y',
    type: 'smallint',
    nullable: true,
  },
];
