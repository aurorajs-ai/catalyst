import { inject, InjectionToken } from '@angular/core';
import { type CanActivateChildFn, type CanActivateFn } from '@angular/router';
import { authEnabledGuard } from './adapters/auth-enabled.guard';

export const AUTH_GUARD = new InjectionToken<CanActivateFn | CanActivateChildFn>('AuthGuard', {
  factory: () => authEnabledGuard,
});

export const AuthGuard: CanActivateFn = (route, state) => {
  const guard = inject(AUTH_GUARD);
  return guard(route, state);
};
