import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'au-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <h1 class="text-2xl font-bold tracking-tight">Dashboard</h1>
      <p class="text-muted-foreground">Manage your dashboard and its widgets.</p>
    </div>
  `,
})
export default class DashboardComponent {}
