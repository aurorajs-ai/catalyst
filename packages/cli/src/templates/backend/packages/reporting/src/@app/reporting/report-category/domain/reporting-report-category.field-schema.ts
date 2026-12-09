/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ReportingReportCategory, derived from blueprint/reporting/report-category.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ReportingReportCategoryFieldSchema: FieldSchema[] = [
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
    name: 'color',
    type: 'varchar',
    nullable: false,
    maxLength: 8,
    // minLength enforced here. BR-REPORT-CATEGORY-001 (#rrggbb hex format) is enforced
    // by reportingAssertValidColor() in each write handler — core-back's varchar handler
    // ignores rules.pattern at runtime, so handler-body validation is the enforcement point.
    rules: { minLength: 1 },
  },
  {
    name: 'reports',
    type: 'relation',
    cardinality: 'many',
    target: () => ReportingReportFieldSchema,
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
