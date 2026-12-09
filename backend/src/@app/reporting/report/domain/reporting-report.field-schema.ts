/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ReportingReport, derived from blueprint/reporting/report.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ReportingReportFieldSchema: FieldSchema[] = [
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
    createOnly: true,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 256,
    rules: { minLength: 1 },
    createOnly: true,
  },
  {
    name: 'description',
    type: 'text',
    nullable: true,
  },
  {
    name: 'categoryId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'category',
    type: 'relation',
    cardinality: 'one',
    target: () => ReportingReportCategoryFieldSchema,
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
    createOnly: true,
  },
  {
    name: 'isSystem',
    type: 'boolean',
    nullable: false,
    createOnly: true,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'visibility',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
    readOnly: true,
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
    readOnly: true,
  },
  {
    name: 'lastRowCount',
    type: 'int',
    nullable: true,
    readOnly: true,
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
