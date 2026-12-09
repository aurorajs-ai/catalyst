/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { findByIdQuery, updateByIdMutation } from './migration.graphql';

export const MIGRATION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
