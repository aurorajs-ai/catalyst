import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from '@aurora/modules/authentication';
import { IonContent, IonSpinner } from '@ionic/angular';

/**
 * Receives the redirect of the sign-in in a desktop browser, where the page itself is replaced.
 * On a device the system browser hands the callback to the application and this page never shows.
 */
@Component({
  selector: 'app-auth-callback',
  imports: [IonContent, IonSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-content class="ion-padding"><ion-spinner /></ion-content>
  `,
})
export class AuthCallback {
  constructor() {
    const router = inject(Router);
    void inject(AuthenticationService)
      .completeSignIn(window.location.href)
      .then((outcome) =>
        router.navigateByUrl(outcome.kind === 'signed-in' ? '/' : '/auth/sign-in', {
          replaceUrl: true,
        }),
      );
  }
}
