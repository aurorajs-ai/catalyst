/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-pull-source.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './sap-pull-source.graphql';

export const SAP_PULL_SOURCE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
