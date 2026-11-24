/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './country.graphql';

export const COUNTRY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
