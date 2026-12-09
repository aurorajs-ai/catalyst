/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamTag, derived from blueprint/iam/tag.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamTagFieldSchema: FieldSchema[] = [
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
    maxLength: 64,
    rules: { minLength: 1 },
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
