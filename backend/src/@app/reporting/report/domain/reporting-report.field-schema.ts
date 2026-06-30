/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for Report, derived from cliter/reporting/report.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ReportFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'definitionKey',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 256,
    rules: { minLength: 1 },
  },
  {
    name: 'description',
    type: 'text',
    nullable: true,
  },
  {
    name: 'category',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'owner',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'updateFrequency',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'selection',
    type: 'json',
    nullable: false,
  },
  {
    name: 'isSystem',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'visibility',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'tenantId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'lastRunAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'lastRowCount',
    type: 'int',
    nullable: true,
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
    name: 'favorites',
    type: 'relation',
    cardinality: 'many',
    target: () => IamAccountFieldSchema,
  },
];
