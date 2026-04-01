import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBookOpen,
  lucideBot,
  lucideChevronRight,
  lucideLayoutDashboard,
  lucideSettings2,
  lucideShield,
  lucideSquareTerminal,
} from '@ng-icons/lucide';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';

import type { NavItem } from './sidebar-data';

@Component({
  selector: 'app-nav-main',
  imports: [HlmSidebarImports, NgIcon, HlmCollapsibleImports, RouterLink],
  providers: [
    provideIcons({
      lucideSquareTerminal,
      lucideBot,
      lucideBookOpen,
      lucideSettings2,
      lucideShield,
      lucideChevronRight,
      lucideLayoutDashboard,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-sidebar-group>
      <div hlmSidebarGroupLabel>Platform</div>
      <ul hlmSidebarMenu>
        @for (item of items(); track item.title) {
          @if (item.items; as subItems) {
            <hlm-collapsible
              class="group/collapsible"
              [expanded]="item.isActive ?? false"
            >
              <li hlmSidebarMenuItem>
                <button
                  hlmCollapsibleTrigger
                  hlmSidebarMenuButton
                >
                  <ng-icon [name]="item.icon" />
                  {{ item.title }}
                  <ng-icon
                    name="lucideChevronRight"
                    class="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90"
                  />
                </button>
                <hlm-collapsible-content>
                  <ul hlmSidebarMenuSub>
                    @for (subItem of subItems; track subItem.title) {
                      <li hlmSidebarMenuSubItem>
                        <a
                          [routerLink]="subItem.url"
                          hlmSidebarMenuSubButton
                        >
                          {{ subItem.title }}
                        </a>
                      </li>
                    }
                  </ul>
                </hlm-collapsible-content>
              </li>
            </hlm-collapsible>
          } @else {
            <li hlmSidebarMenuItem>
              <a
                [routerLink]="item.url"
                hlmSidebarMenuButton
              >
                <ng-icon [name]="item.icon" />
                {{ item.title }}
              </a>
            </li>
          }
        }
      </ul>
    </hlm-sidebar-group>
  `,
})
export class NavMain {
  readonly items = input.required<NavItem[]>();
}
