import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-users-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <h1 class="text-2xl font-bold tracking-tight">Users</h1>
      <p class="text-muted-foreground">Manage your users and their permissions.</p>
    </div>
  `,
})
export default class UsersListComponent {}
