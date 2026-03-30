import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-users-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <h1 class="text-2xl font-bold tracking-tight">User Detail</h1>
      <p class="text-muted-foreground">Create or edit user information.</p>
    </div>
  `,
})
export default class UsersDetailComponent {}
