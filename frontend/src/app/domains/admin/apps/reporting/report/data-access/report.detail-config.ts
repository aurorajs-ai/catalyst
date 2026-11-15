/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.module.yaml
 */
import { findByIdQuery, updateByIdMutation } from './report.graphql';

export const REPORT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
