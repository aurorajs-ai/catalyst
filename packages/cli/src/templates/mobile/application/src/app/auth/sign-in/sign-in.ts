import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService, SignInOutcome } from '@aurora/modules/authentication';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-sign-in',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'auth.SignInTitle' | transloco }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <p>{{ 'auth.SignInDescription' | transloco }}</p>
      @if (problem(); as key) {
        <p
          data-testid="sign-in-problem"
          role="alert"
        >
          {{ key | transloco }}
        </p>
      }
      <ion-button
        [disabled]="busy()"
        expand="block"
        (click)="signIn()"
      >
        {{ 'auth.SignInAction' | transloco }}
      </ion-button>
    </ion-content>
  `,
})
export class SignIn {
  private readonly authentication = inject(AuthenticationService);
  private readonly router = inject(Router);

  protected readonly busy = signal(false);
  protected readonly problem = signal<string | null>(null);

  protected async signIn(): Promise<void> {
    this.busy.set(true);
    this.problem.set(null);
    try {
      const outcome = await this.authentication.signIn();
      this.show(outcome);
      if (outcome.kind === 'signed-in') await this.router.navigateByUrl('/', { replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }

  private show(outcome: SignInOutcome): void {
    const keys: Record<SignInOutcome['kind'], string | null> = {
      'signed-in': null,
      cancelled: null,
      rejected: 'auth.SignInRejected',
      unavailable: 'auth.SignInUnavailable',
    };
    this.problem.set(keys[outcome.kind]);
  }
}
