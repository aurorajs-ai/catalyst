/**
 * @aurora-catalyst-generated
 * @source cliter/tools/file-storage.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './file-storage.graphql';

export const FILE_STORAGE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
