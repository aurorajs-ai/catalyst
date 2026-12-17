import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthenticationService } from '@aurora/modules/authentication';
import { IonButton } from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';

/** A user who can use a single process never sees the menu, so every entry page offers this. */
@Component({
  selector: 'app-sign-out-button',
  imports: [IonButton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-button
      data-testid="sign-out"
      (click)="signOut()"
    >
      {{ 'auth.SignOut' | transloco }}
    </ion-button>
  `,
})
export class SignOutButton {
  private readonly authentication = inject(AuthenticationService);

  protected signOut(): Promise<void> {
    return this.authentication.signOut();
  }
}
