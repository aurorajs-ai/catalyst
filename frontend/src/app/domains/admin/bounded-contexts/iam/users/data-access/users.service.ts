import { Injectable } from '@angular/core';
import { of } from 'rxjs';

// TODO: replace with Apollo integration when apollo-angular is installed

@Injectable({ providedIn: 'root' })
export class UsersService {
  findAll(_query?: Record<string, unknown>) {
    return of({ users: [] });
  }

  findById(_id: string) {
    return of({ user: null });
  }

  create(_payload: Record<string, unknown>) {
    return of({ id: null });
  }

  update(_payload: Record<string, unknown>) {
    return of({ id: null });
  }

  delete(_id: string) {
    return of({ id: null });
  }
}
