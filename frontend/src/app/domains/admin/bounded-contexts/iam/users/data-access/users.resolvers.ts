import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';

import { UsersService } from './users.service';

export const usersListResolver: ResolveFn<unknown> = () => {
  return inject(UsersService).findAll();
};

export const userDetailResolver: ResolveFn<unknown> = (route) => {
  const id = route.paramMap.get('id');
  if (!id || id === 'new') return null;
  return inject(UsersService).findById(id);
};
