import type { CanActivateChildFn, CanActivateFn, CanMatchFn } from '@angular/router';

export const authenticationDisabledGuard: CanActivateFn | CanActivateChildFn = () => true;

export const authenticationDisabledMatchGuard: CanMatchFn = () => true;
