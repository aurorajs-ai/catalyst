/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './production-order-position.graphql';

export const PRODUCTION_ORDER_POSITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
