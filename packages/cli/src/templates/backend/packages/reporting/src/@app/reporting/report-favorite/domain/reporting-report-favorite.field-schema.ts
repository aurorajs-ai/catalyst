/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ReportingReportFavorite, derived from blueprint/reporting/report-favorite.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ReportingReportFavoriteFieldSchema: FieldSchema[] = [
  {
    name: 'reportId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'report',
    type: 'relation',
    cardinality: 'one',
    target: () => ReportingReportFieldSchema,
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
];
