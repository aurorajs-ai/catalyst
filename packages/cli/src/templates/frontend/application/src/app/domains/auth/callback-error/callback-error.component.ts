import { Component } from '@angular/core';
import { startAuthorizationRequest } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { AUTH_STRATEGY } from '../../../../environments/environment.type';

const RETRY_BUTTON_CLASS =
  'bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center rounded-md px-4 py-2 text-sm font-medium';

/**
 * Terminal error page shown when the OAuth Authorization Code exchange fails.
 *
 * Reachable at /callback-error — this route carries NO authentication guard
 * so a failed exchange always has a safe landing place and can never cause an
 * infinite authorize → callback → fail → relaunch loop.
 *
 * "Try again" is an explicit user action that starts a fresh authorize round-trip: a new
 * authorization request in the local strategy, the satellite BFF launcher otherwise.
 */
@Component({
  selector: 'app-callback-error',
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('auth')],
  template: `
    <ng-container *transloco="let t; scope: 'auth'">
      <div class="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 class="text-2xl font-semibold">{{ t('auth.callbackError.Headline') }}</h1>
        <p class="text-muted-foreground max-w-sm text-sm">
          {{ t('auth.callbackError.Message') }}
        </p>
        @if (usesAuthorizationRequest) {
          <button
            type="button"
            [class]="retryButtonClass"
            (click)="retry()"
          >
            {{ t('auth.callbackError.RetryButton') }}
          </button>
        } @else {
          <a
            [class]="retryButtonClass"
            [href]="hubLoginUrl"
          >
            {{ t('auth.callbackError.RetryButton') }}
          </a>
        }
      </div>
    </ng-container>
  `,
})
export default class CallbackErrorComponent {
  readonly retryButtonClass = RETRY_BUTTON_CLASS;

  /** The local strategy owns its authorize round-trip; the satellite BFF route is absent there. */
  readonly usesAuthorizationRequest: boolean = environment.authStrategy === AUTH_STRATEGY.LOCAL;

  /** Direct link to the satellite BFF launcher — always triggers a fresh authorize round-trip. */
  readonly hubLoginUrl: string = `${environment.api.rest}/auth/login`;

  retry(): void {
    void startAuthorizationRequest('');
  }
}
