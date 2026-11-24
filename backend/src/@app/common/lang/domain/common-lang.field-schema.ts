/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for CommonLang, derived from blueprint/common/lang.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const CommonLangFieldSchema: FieldSchema[] = [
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
    name: 'image',
    type: 'varchar',
    nullable: true,
    maxLength: 1022,
  },
  {
    name: 'iso6392',
    type: 'char',
    nullable: false,
    maxLength: 2,
    rules: { minLength: 1 },
  },
  {
    name: 'iso6393',
    type: 'char',
    nullable: false,
    maxLength: 3,
    rules: { minLength: 1 },
  },
  {
    name: 'ietf',
    type: 'char',
    nullable: false,
    maxLength: 5,
    rules: { minLength: 1 },
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'dir',
    type: 'enum',
    nullable: false,
    enumOptions: ['LTR', 'RTL'],
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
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
];
