/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './report.graphql';

export const REPORT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
