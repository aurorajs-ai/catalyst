import { Component } from '@angular/core';

@Component({
  selector: 'admin-home',
  template: `
    <div class="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
      <h1 class="text-2xl font-semibold tracking-tight">Welcome to your Aurora app</h1>
      <p class="text-muted-foreground max-w-md text-sm">
        This is a placeholder home page. Generate your first bounded context with the Aurora
        Catalyst CLI to replace it.
      </p>
    </div>
  `,
})
export default class AdminHome {}
