import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CurrentAccount } from '../account';
import { ProcessAccess } from './process-access';
import { availableProcesses, ProcessDescriptor } from './process-descriptor';

/** The page that explains what the account can do; every refusal ends here. */
export const LANDING_ROUTE = '/';

/**
 * Guards the route of a process. The permissions come from the server, so a direct link waits for
 * them; a process the account may not use is never shown, and neither is one decided on permissions
 * that could not be loaded.
 */
export const processGuard =
  (process: ProcessDescriptor): CanActivateFn =>
  async () => {
    const account = inject(CurrentAccount);
    const router = inject(Router);

    // Permissions that could not be loaded are empty: nothing is allowed on a guess
    await account.ensureLoaded();
    const allowed = availableProcesses([process], account.permissions()).length === 1;
    return allowed ? true : router.createUrlTree([LANDING_ROUTE]);
  };

/**
 * Guards the landing route: exactly one available process opens directly. None, several, or
 * permissions that could not be loaded stay on the landing page, which shows the menu, the
 * explanation or the retry.
 */
export const landingGuard: CanActivateFn = async () => {
  const account = inject(CurrentAccount);
  const router = inject(Router);
  const access = inject(ProcessAccess);

  const outcome = await account.ensureLoaded();
  if (outcome !== 'loaded') return true;

  const [only, ...others] = access.available();
  return only && others.length === 0 ? router.createUrlTree([only.route]) : true;
};
