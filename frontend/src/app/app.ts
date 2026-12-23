import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmToasterImports } from '@spartan-ng/helm/sonner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HlmToasterImports],
  // Outside every layout: a route that a guard blocks still shows its notice.
  template: `
    <router-outlet />
    <hlm-toaster />
  `,
})
export class App {}
