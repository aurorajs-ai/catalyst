import { Component } from '@angular/core';
import { startAuthorizationRequest } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { AUTH_STRATEGY } from '../../../../environments/environment.type';

const SIGN_IN_BUTTON_CLASS =
  'bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center rounded-md px-4 py-2 text-sm font-medium';

/**
 * Terminal "signed out" page shown after a sign-out in authorization-code mode.
 *
 * Reachable at /signed-out — this route carries NO authentication guard so it is
 * always a safe landing place and can NEVER trigger a re-authentication loop (unlike
 * /auth/sign-in which is gated by noLocalAuthGuard and would immediately bounce the
 * user back to the hub if the hub cookie is still valid).
 *
 * This page is used as the `post_logout_redirect_uri` in the RP-initiated hub logout
 * flow. After the hub clears the `hub_session` cookie, it 302-redirects the browser
 * back to this URL, so the user lands here with both the local session and the hub
 * session fully terminated.
 *
 * "Sign in again" is an explicit user action that starts a fresh authorize round-trip: a new
 * authorization request in the local strategy, the satellite BFF launcher otherwise.
 */
@Component({
  selector: 'app-signed-out',
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('auth')],
  template: `
    <ng-container *transloco="let t; scope: 'auth'">
      <div class="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 class="text-2xl font-semibold">{{ t('auth.signedOut.Headline') }}</h1>
        <p class="text-muted-foreground max-w-sm text-sm">
          {{ t('auth.signedOut.Message') }}
        </p>
        @if (usesAuthorizationRequest) {
          <button
            type="button"
            [class]="signInButtonClass"
            (click)="signIn()"
          >
            {{ t('auth.signedOut.SignInButton') }}
          </button>
        } @else {
          <a
            [class]="signInButtonClass"
            [href]="hubLoginUrl"
          >
            {{ t('auth.signedOut.SignInButton') }}
          </a>
        }
      </div>
    </ng-container>
  `,
})
export default class SignedOutComponent {
  readonly signInButtonClass = SIGN_IN_BUTTON_CLASS;

  /** The local strategy owns its authorize round-trip; the satellite BFF route is absent there. */
  readonly usesAuthorizationRequest: boolean = environment.authStrategy === AUTH_STRATEGY.LOCAL;

  /** Direct link to the satellite BFF launcher — triggers a fresh authorize round-trip. */
  readonly hubLoginUrl: string = `${environment.api.rest}/auth/login`;

  signIn(): void {
    void startAuthorizationRequest('');
  }
}
