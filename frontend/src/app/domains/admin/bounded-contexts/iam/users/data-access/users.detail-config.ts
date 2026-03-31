import { CREATE_USER_MUTATION, UPDATE_USER_MUTATION, USER_BY_ID_QUERY } from './users.graphql';

export const USERS_DETAIL_CONFIG = {
  queryObject: USER_BY_ID_QUERY,
  objectKey: 'user',
  mutationCreateObject: CREATE_USER_MUTATION,
  mutationUpdateObject: UPDATE_USER_MUTATION,
} as const;
