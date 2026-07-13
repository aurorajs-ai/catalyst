/**
 * MANUALLY ADDED (add-custom-fields, task 5.2 reconciliation) — the generator (Group 1,
 * aurora-catalyst-cli) did not emit a FieldSchema for the `iam_tag_custom_field_value` satellite
 * table nor the `relation` entry on `IamTagFieldSchema` that design.md D2 point 5 calls for
 * ("FieldSchema `relation` entry — so `@Format`/`@ApplySchema` format nested value rows
 * automatically"). Hand-authored here, following the shape of every other `*.field-schema.ts`
 * in this module tree (see `catalyst-field-schema` skill). Flag for the CLI template.
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

export const IamTagCustomFieldValueFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false, maxLength: 36 },
  { name: 'tagId', type: 'id', nullable: false, maxLength: 36 },
  { name: 'definitionId', type: 'id', nullable: false, maxLength: 36 },
  { name: 'valueText', type: 'text', nullable: true },
  { name: 'valueNumber', type: 'decimal', nullable: true },
  { name: 'valueDate', type: 'dateTime', nullable: true },
  { name: 'valueBoolean', type: 'boolean', nullable: true },
  { name: 'valueOptionId', type: 'id', nullable: true, maxLength: 36 },
  { name: 'valueOptionIds', type: 'array', nullable: true },
  { name: 'createdAt', type: 'dateTime', nullable: true },
  { name: 'updatedAt', type: 'dateTime', nullable: true },
];
