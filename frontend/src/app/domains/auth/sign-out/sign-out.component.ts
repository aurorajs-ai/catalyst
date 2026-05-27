import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from '@aurora';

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
    // credentials; we redirect to the login page once it settles.
    this.authenticationService.signOut().subscribe(() => {
      this.router.navigate(['/auth/sign-in']);
    });
  }
}
