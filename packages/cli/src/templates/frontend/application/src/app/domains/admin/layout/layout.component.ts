import { NgComponentOutlet } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommandPalette } from '@aurora/modules/command-palette';
import { HelpAssistantEntry, ManualHelpPanel } from '@aurora/modules/manual';
import { provideIcons } from '@ng-icons/core';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { HlmToasterImports } from '@spartan-ng/helm/sonner';

import { navigationIcons } from '../navigation-data';
import { AppSidebar } from './sidebar/app-sidebar';
import { SiteHeader } from './site-header';

@Component({
  selector: 'admin-layout',
  imports: [
    RouterOutlet,
    HlmSidebarImports,
    HlmToasterImports,
    ManualHelpPanel,
    CommandPalette,
    NgComponentOutlet,
    AppSidebar,
    SiteHeader,
  ],
  // The palette's Go to rows render sidebar icon names; `@aurora` cannot import them, so they
  // are provided here, above the palette and its dialog.
  providers: [provideIcons(navigationIcons)],
  template: `
    <app-sidebar>
      <!-- clip, not hidden: hidden turns main into a scroll container, so a sticky element inside
           (the /manual index) would never stick to the viewport. -->
      <main
        class="min-w-0 overflow-x-clip"
        hlmSidebarInset
      >
        <app-site-header />
        <div class="flex min-h-0 flex-1 flex-col px-4 pb-4">
          <router-outlet />
        </div>
      </main>
    </app-sidebar>
    <au-manual-help-panel />
    <au-command-palette />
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
