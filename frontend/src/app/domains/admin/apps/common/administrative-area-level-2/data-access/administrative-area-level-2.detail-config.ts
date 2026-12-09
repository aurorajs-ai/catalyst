/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './administrative-area-level-2.graphql';

export const ADMINISTRATIVE_AREA_LEVEL_2_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
