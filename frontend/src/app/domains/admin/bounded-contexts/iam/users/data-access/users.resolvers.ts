import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';

import { map } from 'rxjs';

import { UsersService } from './users.service';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const usersListResolver: ResolveFn<{ users: User[] }> = () => {
  return inject(UsersService).findAll();
};

export const userDetailResolver: ResolveFn<{ user: User } | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id || id === 'new') return null;
  return inject(UsersService)
    .findById(id)
    .pipe(map((data) => data ?? null));
};
