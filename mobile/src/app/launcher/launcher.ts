import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CurrentAccount } from '@aurora/modules/account';
import { ProcessAccess } from '@aurora/modules/processes';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { SignOutButton } from '../shared/sign-out-button';

/**
 * Where the application lands after the sign-in. A single process never reaches it (the landing
 * guard opens it); it shows the menu when there are several, the explanation when there is none,
 * and a retry when the permissions could not be loaded.
 */
@Component({
  selector: 'app-launcher',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonIcon,
    IonSpinner,
    SignOutButton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'processes.MenuTitle' | transloco }}</ion-title>
        <ion-buttons slot="end">
          <app-sign-out-button />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      @switch (account.status()) {
        @case ('unavailable') {
          <section
            data-testid="permissions-unavailable"
            role="alert"
          >
            <h2>{{ 'processes.UnavailableTitle' | transloco }}</h2>
            <p>{{ 'processes.UnavailableMessage' | transloco }}</p>
            <ion-button
              data-testid="retry"
              expand="block"
              (click)="retry()"
            >
              {{ 'Retry' | transloco }}
            </ion-button>
          </section>
        }
        @case ('loaded') {
          @if (access.available().length === 0) {
            <section data-testid="no-process">
              <h2>{{ 'processes.NoneTitle' | transloco }}</h2>
              <p>{{ 'processes.NoneMessage' | transloco }}</p>
            </section>
          } @else {
            <ion-list
              data-testid="process-menu"
              lines="full"
            >
              @for (process of access.available(); track process.id) {
                <ion-item
                  data-testid="process-entry"
                  [attr.data-process]="process.id"
                  button
                  detail
                  (click)="open(process.route)"
                >
                  <ion-icon
                    aria-hidden="true"
                    [icon]="process.icon"
                    slot="start"
                  />
                  <ion-label>{{ process.titleKey | transloco }}</ion-label>
                </ion-item>
              }
            </ion-list>
          }
        }
        @default {
          <ion-spinner [attr.aria-label]="'Loading' | transloco" />
        }
      }
    </ion-content>
  `,
})
export class Launcher {
  protected readonly account = inject(CurrentAccount);
  protected readonly access = inject(ProcessAccess);
  private readonly router = inject(Router);

  constructor() {
    void this.account.ensureLoaded();
  }

  protected open(route: string): void {
    void this.router.navigateByUrl(route);
  }

  protected async retry(): Promise<void> {
    const outcome = await this.account.load();
    const [only, ...others] = this.access.available();
    if (outcome === 'loaded' && only && others.length === 0) {
      void this.router.navigateByUrl(only.route, { replaceUrl: true });
    }
  }
}
