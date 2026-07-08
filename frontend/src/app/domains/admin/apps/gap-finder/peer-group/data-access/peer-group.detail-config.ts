/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { createMutation, fields, findByIdQuery, updateByIdMutation } from './peer-group.graphql';

export const PEER_GROUP_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
