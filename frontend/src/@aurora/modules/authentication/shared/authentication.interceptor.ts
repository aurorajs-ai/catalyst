import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { isTokenExpired } from './authentication.functions';
import { AuthenticationService } from './authentication.service';

/**
 * Intercept
 *
 * @param req
 * @param next
 */
export const authenticationInterceptor = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const authenticationService = inject(AuthenticationService);

  // Clone the request object
  let newReq = req.clone();

  // Request
  //
  // If the access token didn't expire, add the Authorization header.
  // We won't add the Authorization header if the access token expired.
  // This will force the server to return a "401 Unauthorized" response
  // for the protected API routes which our response interceptor will
  // catch and delete the access token from the local storage while logging
  // the user out from the app.
  if (authenticationService.accessToken && !isTokenExpired(authenticationService.accessToken())) {
    newReq = req.clone({
      headers: req.headers.set('Authorization', 'Bearer ' + authenticationService.accessToken()),
    });
  }

  // Response
  return next(newReq).pipe(
    catchError((error) => {
      // Catch "401 Unauthorized" responses
      if (error instanceof HttpErrorResponse && error.status === 401) {
        // Sign out
        authenticationService.signOut();

        // Reload the app
        location.reload();
      }

      return throwError(() => error);
    }),
  );
};
