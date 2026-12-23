import { Component, inject, OnInit, signal } from '@angular/core';
import { AuthenticationService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { environment } from 'environments/environment';

/**
 * The texts are in the `navigation` scope, which loads at startup: the page must be able to report
 * a failure when the network is down.
 */
@Component({
  selector: 'app-sign-out',
  imports: [HlmButtonImports, TranslocoDirective],
  providers: [provideTranslocoScope('navigation')],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'navigation'">
      <div class="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        @if (failed()) {
          <div
            role="alert"
            class="flex flex-col gap-4"
          >
            <h1 class="text-2xl font-semibold">
              {{ t('navigation.Session.SignOutFailedHeadline') }}
            </h1>
            <p class="text-muted-foreground max-w-sm text-sm">
              {{ t('navigation.Session.SignOutFailedMessage') }}
            </p>
          </div>
          <button
            type="button"
            hlmBtn
            (click)="signOut()"
          >
            {{ t('navigation.Session.Retry') }}
          </button>
        } @else {
          <p
            role="status"
            class="text-muted-foreground text-sm"
          >
            {{ t('navigation.Session.SigningOut') }}
          </p>
        }
      </div>
    </ng-container>
  `,
})
export default class SignOutComponent implements OnInit {
  private readonly authenticationService = inject(AuthenticationService);

  readonly failed = signal(false);

  ngOnInit(): void {
    this.signOut();
  }

  signOut(): void {
    this.failed.set(false);
    this.authenticationService.signOut().subscribe({
      next: () => {
        // The session of the issuer is a cookie that only a navigation can end; while it lives, the
        // next authorization request signs the user back in silently. The backend knows where to go.
        window.location.href = `${environment.api.rest}/auth/logout`;
      },
      error: () => this.failed.set(true),
    });
  }
}
