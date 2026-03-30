import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmBreadCrumbImports } from '@spartan-ng/helm/breadcrumb';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';

@Component({
  selector: 'app-site-header',
  imports: [HlmSidebarImports, HlmSeparatorImports, HlmBreadCrumbImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex h-16 shrink-0 items-center gap-2">
      <div class="flex items-center gap-2 px-4">
        <button hlmSidebarTrigger></button>
        <hlm-separator
          class="mr-2 data-[orientation=vertical]:h-4"
          orientation="vertical"
        />
        <nav hlmBreadcrumb>
          <ol hlmBreadcrumbList>
            <li
              class="hidden sm:block"
              hlmBreadcrumbItem
            >
              <a
                hlmBreadcrumbLink
                link="/"
              >
                Home
              </a>
            </li>
            <li
              class="hidden sm:block"
              hlmBreadcrumbSeparator
            ></li>
            <li hlmBreadcrumbItem>
              <a hlmBreadcrumbPage>Dashboard</a>
            </li>
          </ol>
        </nav>
      </div>
    </header>
  `,
})
export class SiteHeader {}
