import type { ResolveFn } from '@angular/router';
import { useGraphqlFind, useGraphqlFindById } from '@aurora';

import { USERS_QUERY, USER_BY_ID_QUERY } from './users.graphql';
import type { User } from './users.types';

export const usersListResolver: ResolveFn<User[]> = () => {
  return useGraphqlFind<User>(USERS_QUERY, 'users').findAll();
};

export const userDetailResolver: ResolveFn<User | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id || id === 'new') return null;
  return useGraphqlFindById<User>(USER_BY_ID_QUERY, 'user').findById(id);
};
