import { NgComponentOutlet } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HelpAssistantEntry, ManualHelpPanel } from '@aurora/modules/manual';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { HlmToasterImports } from '@spartan-ng/helm/sonner';

import { AppSidebar } from './sidebar/app-sidebar';
import { SiteHeader } from './site-header';

@Component({
  selector: 'admin-layout',
  imports: [
    RouterOutlet,
    HlmSidebarImports,
    HlmToasterImports,
    ManualHelpPanel,
    NgComponentOutlet,
    AppSidebar,
    SiteHeader,
  ],
  template: `
    <app-sidebar>
      <main
        class="min-w-0 overflow-x-hidden"
        hlmSidebarInset
      >
        <app-site-header />
        <div class="flex min-h-0 flex-1 flex-col px-4 pb-4">
          <router-outlet />
        </div>
      </main>
    </app-sidebar>
    <au-manual-help-panel />
    @if (helpAssistant.hasValue() && helpAssistant.value(); as component) {
      <ng-container [ngComponentOutlet]="component" />
    }
    <hlm-toaster />
  `,
})
export default class AdminLayout {
  private readonly helpAssistantEntry = inject(HelpAssistantEntry, { optional: true });

  protected readonly helpAssistant = resource({
    loader: () => this.helpAssistantEntry?.loadComponent() ?? Promise.resolve(null),
  });
}
