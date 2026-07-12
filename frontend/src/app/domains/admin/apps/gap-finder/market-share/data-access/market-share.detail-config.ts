/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { createMutation, fields, findByIdQuery, updateByIdMutation } from './market-share.graphql';

export const MARKET_SHARE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
