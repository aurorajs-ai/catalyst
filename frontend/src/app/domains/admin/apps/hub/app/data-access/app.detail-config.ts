/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './app.graphql';

export const APP_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
