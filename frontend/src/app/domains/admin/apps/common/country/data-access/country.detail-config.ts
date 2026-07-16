/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { createMutation, fields, findByIdQuery, updateByIdMutation } from './country.graphql';

export const COUNTRY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
