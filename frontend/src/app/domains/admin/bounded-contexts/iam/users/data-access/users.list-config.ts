import { DELETE_USER_MUTATION, USERS_QUERY } from './users.graphql';

export const USERS_LIST_CONFIG = {
  queryPagination: USERS_QUERY,
  paginationKey: 'users',
  queryObjects: USERS_QUERY,
  objectsKey: 'users',
  mutationDeleteObjectById: DELETE_USER_MUTATION,
} as const;
