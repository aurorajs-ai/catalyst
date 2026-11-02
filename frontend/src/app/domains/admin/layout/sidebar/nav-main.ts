import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBookOpen,
  lucideChevronRight,
  lucideSettings2,
  lucideSquareTerminal,
} from '@ng-icons/lucide';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { navigationIcons } from '../../navigation-data';
import { hasActiveNavDescendant, injectCurrentUrl } from './nav-active';
import { NavSubItems } from './nav-sub-items';
import type { NavItem } from './types';

@Component({
  selector: 'app-nav-main',
  imports: [
    HlmSidebarImports,
    NgIcon,
    HlmCollapsibleImports,
    RouterLink,
    RouterLinkActive,
    NavSubItems,
  ],
  providers: [
    // Framework icons stay inline (sidebar chrome). The icons of every bounded context come from
    // `navigationIcons` in `navigation-data.ts` — do NOT add `lucide*` icons here for items
    // declared in a `<bc>.navigation.ts`.
    provideIcons({
      lucideSquareTerminal,
      lucideBookOpen,
      lucideSettings2,
      lucideChevronRight,
      ...navigationIcons,
    }),
  ],
  template: `
    <hlm-sidebar-group>
      <div hlmSidebarGroupLabel>{{ label() }}</div>
      <ul hlmSidebarMenu>
        @for (item of items(); track item.title) {
          @if (item.items; as subItems) {
            <hlm-collapsible
              class="group/collapsible"
              [expanded]="isExpanded(item)"
            >
              <li hlmSidebarMenuItem>
                <button
                  class="text-start"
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
                    <app-nav-sub-items [items]="subItems" />
                  </ul>
                </hlm-collapsible-content>
              </li>
            </hlm-collapsible>
          } @else {
            <li hlmSidebarMenuItem>
              <a
                #rla="routerLinkActive"
                [routerLink]="item.url"
                [isActive]="rla.isActive"
                routerLinkActive
                hlmSidebarMenuButton
                closeMobileSidebarOnClick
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
  // inputs
  readonly label = input.required<string>();
  readonly items = input.required<NavItem[]>();

  // signals
  private readonly url = injectCurrentUrl();

  isExpanded(item: NavItem): boolean {
    return hasActiveNavDescendant(this.url(), item);
  }
}
