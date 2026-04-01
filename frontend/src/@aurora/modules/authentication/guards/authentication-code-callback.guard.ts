import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { environment } from 'environments/environment';
import { catchError, map, of } from 'rxjs';
import { AuthenticationService } from '../shared/authentication.service';
import type { Credentials } from '../shared/authentication.types';

export const authenticationCodeCallbackGuard: CanActivateFn = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const authenticationService = inject(AuthenticationService);
  const code = route.queryParamMap.get('code');
  const state = route.queryParamMap.get('state');

  if (!code) {
    return of(router.createUrlTree(['/']));
  }

  return http.post<Credentials>(`${environment.api.rest}/auth/token`, { code, state }).pipe(
    map((credentials) => {
      authenticationService.setCredentials(credentials);
      const redirectURL = route.queryParamMap.get('redirectURL') ?? '/';
      return router.createUrlTree([redirectURL]);
    }),
    catchError(() => {
      window.location.href = `${environment.api.rest}/auth/login`;
      return of(false);
    }),
  );
};
