import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';

import {
  CREATE_USER_MUTATION,
  DELETE_USER_MUTATION,
  UPDATE_USER_MUTATION,
  USER_BY_ID_QUERY,
  USERS_QUERY,
} from './users.graphql';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly apollo = inject(Apollo);

  findAll(query?: Record<string, unknown>, constraint?: Record<string, unknown>) {
    return this.apollo
      .query<{ users: User[] }>({
        query: USERS_QUERY,
        variables: { query, constraint },
      })
      .pipe(map((result) => result.data ?? { users: [] }));
  }

  findById(id: string, constraint?: Record<string, unknown>) {
    return this.apollo
      .query<{ user: User }>({
        query: USER_BY_ID_QUERY,
        variables: { id, constraint },
      })
      .pipe(map((result) => result.data ?? null));
  }

  create(payload: Record<string, unknown>) {
    return this.apollo
      .mutate<{ iamCreateUser: { id: string } }>({
        mutation: CREATE_USER_MUTATION,
        variables: { payload },
      })
      .pipe(map((result) => result.data?.iamCreateUser));
  }

  update(payload: Record<string, unknown>) {
    return this.apollo
      .mutate<{ iamUpdateUser: { id: string } }>({
        mutation: UPDATE_USER_MUTATION,
        variables: { payload },
      })
      .pipe(map((result) => result.data?.iamUpdateUser));
  }

  delete(id: string) {
    return this.apollo
      .mutate<{ iamDeleteUserById: { id: string } }>({
        mutation: DELETE_USER_MUTATION,
        variables: { id },
      })
      .pipe(map((result) => result.data?.iamDeleteUserById));
  }
}
