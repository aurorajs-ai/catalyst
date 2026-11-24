import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { avatarFallbackClass, CurrentAccountService } from '@aurora';
import { ManualService } from '@aurora/modules/manual';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBadgeCheck,
  lucideBookOpen,
  lucideChevronsUpDown,
  lucideLogOut,
} from '@ng-icons/lucide';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmSidebarImports, HlmSidebarService } from '@spartan-ng/helm/sidebar';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';

import type { NavUser as NavUserData } from './types';

@Component({
  selector: 'app-nav-user',
  imports: [
    HlmSidebarImports,
    HlmAvatarImports,
    NgIcon,
    HlmDropdownMenuImports,
    HlmTooltipImports,
    NgTemplateOutlet,
    RouterLink,
    TranslocoDirective,
  ],
  providers: [
    provideIcons({
      lucideChevronsUpDown,
      lucideBadgeCheck,
      lucideBookOpen,
      lucideLogOut,
    }),
    // Own scope, as site-header does: without it `*transloco` inherits the root 'error' scope of
    // the Apollo provider, which has no translation file, and the menu never renders.
    provideTranslocoScope('navigation'),
  ],
  template: `
    @let u = user();
    <ng-template #avatar>
      <hlm-avatar class="rounded-lg">
        <!-- Rendered only with a photo: Spartan keeps a loaded image shown after its src is
             cleared, so removing the photo would leave the alt text instead of the initials. -->
        @if (avatarSrc(); as src) {
          <img
            [src]="src"
            [alt]="u.name"
            hlmAvatarImage
          />
        }
        <span
          class="rounded-lg"
          [class]="fallbackClass()"
          hlmAvatarFallback
        >
          {{ initials() }}
        </span>
      </hlm-avatar>
    </ng-template>

    <ul
      *transloco="let t"
      hlmSidebarMenu
    >
      <!-- The manual paths of this menu start with this tooltip, as the header controls do with
           theirs. On the item, not the button: the button's own tooltip shows only while the
           sidebar is collapsed. Not an aria-label: it would replace the visible name (WCAG 2.5.3);
           the sr-only text gives screen readers the same word after the name. -->
      <li
        [hlmTooltip]="t('navigation.ProfileMenu')"
        hlmSidebarMenuItem
      >
        <button
          [hlmDropdownMenuTrigger]="menu"
          [side]="_menuSide()"
          hlmSidebarMenuButton
          size="lg"
          align="end"
        >
          <ng-container [ngTemplateOutlet]="avatar" />
          <div class="grid flex-1 text-left text-sm leading-tight">
            <span class="truncate font-medium">{{ u.name }}</span>
            <span class="truncate text-xs">{{ u.email }}</span>
          </div>
          <span class="sr-only">{{ t('navigation.ProfileMenu') }}</span>
          <ng-icon
            name="lucideChevronsUpDown"
            class="ml-auto text-base"
          />
        </button>
      </li>
    </ul>

    <ng-template #menu>
      <ng-container *transloco="let t">
        <hlm-dropdown-menu class="min-w-56 rounded-lg">
          <hlm-dropdown-menu-label>
            <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              <ng-container [ngTemplateOutlet]="avatar" />
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-medium">{{ u.name }}</span>
                <span class="truncate text-xs">{{ u.email }}</span>
              </div>
            </div>
          </hlm-dropdown-menu-label>
          <hlm-dropdown-menu-separator />
          <hlm-dropdown-menu-group>
            <button
              data-testid="account"
              hlmDropdownMenuItem
              (click)="openProfile()"
            >
              <ng-icon name="lucideBadgeCheck" />
              {{ t('navigation.Account') }}
            </button>
            @if (hasManual()) {
              <button
                data-testid="user-manual"
                hlmDropdownMenuItem
                routerLink="/manual"
              >
                <ng-icon name="lucideBookOpen" />
                {{ t('navigation.UserManual') }}
              </button>
            }
          </hlm-dropdown-menu-group>
          <hlm-dropdown-menu-separator />
          <button
            data-testid="log-out"
            hlmDropdownMenuItem
            routerLink="/sign-out"
          >
            <ng-icon name="lucideLogOut" />
            {{ t('navigation.LogOut') }}
          </button>
        </hlm-dropdown-menu>
      </ng-container>
    </ng-template>
  `,
})
export class NavUser {
  private readonly _sidebarService = inject(HlmSidebarService);
  // The shell reaches the account through the port only: the profile dialog and the photo belong
  // to the IAM adapter, and this file ships in the application template, which may have no IAM.
  private readonly currentAccount = inject(CurrentAccountService);
  protected readonly _menuSide = computed(() =>
    this._sidebarService.isMobile() ? 'top' : 'right',
  );

  readonly user = input.required<NavUserData>();

  // The backend already filters the index by the user's permissions: an empty index means there is
  // nothing this user may read, so the entry stays hidden.
  private readonly manualIndex = inject(ManualService).index;
  protected readonly hasManual = computed(() => this.manualIndex().length > 0);

  protected readonly avatarSrc = this.currentAccount.avatarSrc;
  protected readonly initials = this.currentAccount.initials;
  protected readonly fallbackClass = computed(() =>
    avatarFallbackClass(this.currentAccount.accountId()),
  );

  protected openProfile(): void {
    this.currentAccount.openProfile();
  }
}
