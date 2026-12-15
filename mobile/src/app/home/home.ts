import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthenticationService } from '@aurora/modules/authentication';
import { IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-home',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Aurora Mobile</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="signOut()">{{ 'auth.SignOut' | transloco }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">Placeholder</ion-content>
  `,
})
export class Home {
  private readonly authentication = inject(AuthenticationService);

  protected signOut(): Promise<void> {
    return this.authentication.signOut();
  }
}
