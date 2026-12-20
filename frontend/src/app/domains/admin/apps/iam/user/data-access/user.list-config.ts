/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { deleteByIdMutation } from './user.graphql';

export const USER_LIST_CONFIG = {
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
