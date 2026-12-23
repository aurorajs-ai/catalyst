import { Component, inject, OnInit } from '@angular/core';
import { AuthenticationService } from '@aurora';
import { environment } from 'environments/environment';

@Component({
  selector: 'app-sign-out',
  host: { class: 'block' },
  template: `
    <div class="text-muted-foreground flex min-h-svh items-center justify-center text-sm">
      Signing out…
    </div>
  `,
})
export default class SignOutComponent implements OnInit {
  private readonly authenticationService = inject(AuthenticationService);

  ngOnInit(): void {
    this.authenticationService.signOut().subscribe(() => {
      // The session of the issuer is a cookie that only a navigation can end; while it lives, the
      // next authorization request signs the user back in silently. The backend knows where to go.
      window.location.href = `${environment.api.rest}/auth/logout`;
    });
  }
}
