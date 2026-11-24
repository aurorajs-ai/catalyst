/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './administrative-area-level-3.graphql';

export const ADMINISTRATIVE_AREA_LEVEL_3_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
