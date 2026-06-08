import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { environment } from 'environments/environment';
import { AUTH_STRATEGY, type AuthStrategy } from '../../../../environments/environment.type';

/**
 * Returns the Angular router path the app should navigate to after a local sign-out.
 *
 * Exported so unit tests can assert the correct destination for each strategy
 * without mounting the full component. Inverting the condition in this function
 * will immediately break those tests.
 *
 *   - AUTH_STRATEGY.PASSWORD            → '/auth/sign-in' (local login form).
 *   - AUTH_STRATEGY.AUTHORIZATION_CODE  → '/signed-out'   (static terminal page, no hub bounce).
 *
 * NOTE: this clears the SATELLITE-LOCAL session only. Terminating the hub session
 * (RP-initiated logout / front-channel logout) is a DEFERRED FOLLOW-UP. Without
 * it, navigating to a protected route may silently re-authenticate the user via
 * the still-valid hub cookie.
 */
export const signOutDestinationForStrategy = (strategy: AuthStrategy): string => {
  if (strategy === AUTH_STRATEGY.AUTHORIZATION_CODE) {
    // Do NOT redirect to /auth — noLocalAuthGuard would immediately bounce
    // the user back to the hub (re-authentication loop).
    return '/signed-out';
  }

  return '/auth/sign-in';
};

@Component({
  selector: 'app-sign-out',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="text-muted-foreground flex min-h-svh items-center justify-center text-sm">
      Signing out…
    </div>
  `,
})
export default class SignOutComponent implements OnInit {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    // signOut() revokes the session server-side (best-effort) and always clears local
    // credentials; we redirect once it settles.
    //
    // NOTE: this clears the SATELLITE-LOCAL session only. Terminating the hub session
    // (RP-initiated logout / front-channel logout) is a DEFERRED FOLLOW-UP. Without
    // it, navigating to a protected route may silently re-authenticate the user via
    // the still-valid hub cookie.
    this.authenticationService.signOut().subscribe(() => {
      const destination = signOutDestinationForStrategy(environment.authStrategy);
      this.router.navigate([destination]);
    });
  }
}
