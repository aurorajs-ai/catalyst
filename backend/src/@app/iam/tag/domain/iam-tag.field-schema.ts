/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 *
 * MANUALLY RECONCILED (add-custom-fields, task 5.2) — added the `customFieldValues` relation
 * entry the generator should have emitted (design.md D2 point 5). Re-apply if a future regen of
 * this file overwrites it before the CLI template catches up.
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

import { IamTagCustomFieldValueFieldSchema } from './iam-tag-custom-field-value.field-schema';

/**
 * Field schema for IamTag, derived from cliter/iam/tag.aurora.yaml.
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
  {
    name: 'customFieldValues',
    type: 'relation',
    cardinality: 'many',
    target: () => IamTagCustomFieldValueFieldSchema,
  },
];
