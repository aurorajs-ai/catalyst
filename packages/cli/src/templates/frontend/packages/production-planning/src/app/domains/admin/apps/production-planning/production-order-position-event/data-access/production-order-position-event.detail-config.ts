/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './production-order-position-event.graphql';

export const PRODUCTION_ORDER_POSITION_EVENT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
