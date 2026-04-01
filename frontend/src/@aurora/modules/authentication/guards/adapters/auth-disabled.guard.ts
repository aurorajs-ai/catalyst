import type { CanActivateChildFn, CanActivateFn, CanMatchFn } from '@angular/router';

export const authDisabledGuard: CanActivateFn | CanActivateChildFn = () => true;

export const authDisabledMatchGuard: CanMatchFn = () => true;
