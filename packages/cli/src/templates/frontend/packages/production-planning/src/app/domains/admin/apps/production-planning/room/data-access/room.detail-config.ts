/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './room.graphql';

export const ROOM_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
