import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';

import { AppSidebar } from '../../../layout/sidebar/app-sidebar';
import { SiteHeader } from '../../../layout/site-header';

@Component({
  selector: 'admin-layout',
  imports: [RouterOutlet, HlmSidebarImports, AppSidebar, SiteHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sidebar>
      <main hlmSidebarInset>
        <app-site-header />
        <div class="flex flex-1 flex-col gap-4 p-4">
          <router-outlet />
        </div>
      </main>
    </app-sidebar>
  `,
})
export default class AdminLayout {}
