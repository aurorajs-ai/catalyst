import { FieldSchema } from '@aurora/services/type-handlers';

/**
 * Field schema for IamTag, derived from cliter/iam/tag.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamTagFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
  },
  {
    name: 'name',
    type: 'varchar',
    maxLength: 64,
    nullable: false,
    rules: { minLength: 1 },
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
