import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  AuthenticationService,
  BreadcrumbService,
  LangService,
  ManualHelpService,
  ManualService,
  ThemePaletteService,
  TokenStore,
} from '@aurora';
import { CommandPaletteTrigger } from '@aurora/modules/command-palette';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheck,
  lucideCircleHelp,
  lucideLanguages,
  lucideMaximize,
  lucideMinimize,
  lucideMonitor,
  lucideMoon,
  lucideSun,
  lucideSwatchBook,
  lucideVenetianMask,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmBreadcrumbImports } from '@spartan-ng/helm/breadcrumb';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { environment } from 'environments/environment';

type Theme = 'light' | 'dark' | 'system';

@Component({
  selector: 'app-site-header',
  imports: [
    RouterLink,
    CommandPaletteTrigger,
    TranslocoDirective,
    NgIcon,
    HlmSidebarImports,
    HlmSeparatorImports,
    HlmBreadcrumbImports,
    HlmButtonImports,
    HlmDropdownMenuImports,
    HlmTooltipImports,
  ],
  providers: [
    provideTranslocoScope('navigation'),
    provideIcons({
      lucideCheck,
      lucideCircleHelp,
      lucideLanguages,
      lucideMaximize,
      lucideMinimize,
      lucideMoon,
      lucideMonitor,
      lucideSun,
      lucideSwatchBook,
      lucideVenetianMask,
    }),
  ],
  template: `
    <header class="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
      <div class="flex items-center gap-2">
        <button hlmSidebarTrigger></button>
        <hlm-separator
          class="mr-2 data-[orientation=vertical]:h-4"
          orientation="vertical"
        />
        @if (breadcrumbs().length) {
          <nav
            *transloco="let t"
            hlmBreadcrumb
          >
            <ol hlmBreadcrumbList>
              @for (crumb of breadcrumbs(); track $index; let last = $last) {
                <li
                  class="hidden sm:block"
                  hlmBreadcrumbItem
                >
                  @if (last) {
                    <a hlmBreadcrumbPage>{{ t(crumb.translation) }}</a>
                  } @else {
                    <a
                      [link]="crumb.link ?? '.'"
                      hlmBreadcrumbLink
                    >
                      {{ t(crumb.translation) }}
                    </a>
                  }
                </li>
                @if (!last) {
                  <li
                    class="hidden sm:block"
                    hlmBreadcrumbSeparator
                  ></li>
                }
              }
            </ol>
          </nav>
        }
      </div>

      <div class="flex items-center gap-1">
        <!-- Impersonation indicator — visible for the whole impersonated session (design D8) -->
        @if (isImpersonating()) {
          <ng-container *transloco="let t">
            <button
              class="relative mr-2 text-amber-600"
              [hlmTooltip]="t('navigation.Impersonation.Tooltip')"
              position="bottom"
              hlmBtn
              variant="ghost"
              size="icon-sm"
              (click)="endImpersonation()"
            >
              <ng-icon name="lucideVenetianMask" />
              <span
                class="border-background absolute -top-0.5 -right-0.5 inline-block size-2 rounded-full border bg-amber-500"
              ></span>
              <span class="sr-only">{{ t('navigation.Impersonation.Tooltip') }}</span>
            </button>
          </ng-container>
        }

        <au-command-palette-trigger />

        <!-- The only help action: the chapter of the current screen, or the search when none documents it -->
        @if (manual.index().length) {
          <ng-container *transloco="let t">
            <button
              data-testid="site-header-help"
              [hlmTooltip]="t('navigation.Help')"
              data-tour="layout.help"
              position="bottom"
              hlmBtn
              variant="ghost"
              size="icon-sm"
              (click)="openHelp()"
            >
              <ng-icon name="lucideCircleHelp" />
              <span class="sr-only">{{ t('navigation.Help') }}</span>
            </button>
          </ng-container>
        }

        <ng-container *transloco="let t">
          <!-- Language -->
          <button
            [hlmDropdownMenuTrigger]="langMenu"
            [hlmTooltip]="t('navigation.Language')"
            position="bottom"
            hlmBtn
            variant="ghost"
            size="icon-sm"
          >
            <ng-icon name="lucideLanguages" />
          </button>
          <ng-template #langMenu>
            <hlm-dropdown-menu class="w-36">
              @for (lang of langs(); track lang.id) {
                <button
                  hlmDropdownMenuItem
                  (click)="setLang(lang.iso6392)"
                >
                  <ng-icon
                    name="lucideCheck"
                    class="mr-2"
                    [class.invisible]="currentLang() !== lang.iso6392"
                  />
                  {{ lang.name }}
                </button>
              }
            </hlm-dropdown-menu>
          </ng-template>

          <!-- Fullscreen -->
          <button
            [hlmTooltip]="
              isFullscreen() ? t('navigation.ExitFullscreen') : t('navigation.Fullscreen')
            "
            position="bottom"
            hlmBtn
            variant="ghost"
            size="icon-sm"
            (click)="toggleFullscreen()"
          >
            <ng-icon [name]="isFullscreen() ? 'lucideMinimize' : 'lucideMaximize'" />
          </button>

          <!-- Palette selector (orthogonal to light/dark; dev/staging only, hidden in prod) -->
          @if (showPaletteSelector) {
            <button
              [hlmDropdownMenuTrigger]="paletteMenu"
              [hlmTooltip]="t('navigation.Palette')"
              position="bottom"
              hlmBtn
              variant="ghost"
              size="icon-sm"
            >
              <ng-icon name="lucideSwatchBook" />
            </button>
            <ng-template #paletteMenu>
              <hlm-dropdown-menu class="w-44">
                @for (palette of palettes; track palette.id) {
                  <button
                    hlmDropdownMenuItem
                    (click)="setPalette(palette.id)"
                  >
                    <ng-icon
                      name="lucideCheck"
                      class="mr-2"
                      [class.invisible]="activePalette() !== palette.id"
                    />
                    {{ palette.label }}
                  </button>
                }
              </hlm-dropdown-menu>
            </ng-template>
          }

          <!-- Theme (light / dark / system) -->
          <button
            [hlmDropdownMenuTrigger]="themeMenu"
            [hlmTooltip]="t('navigation.Theme')"
            position="bottom"
            hlmBtn
            variant="ghost"
            size="icon-sm"
          >
            <ng-icon [name]="themeIcon()" />
          </button>
          <ng-template #themeMenu>
            <hlm-dropdown-menu class="w-36">
              <button
                [checked]="theme() === 'light'"
                hlmDropdownMenuCheckbox
                (triggered)="setTheme('light')"
              >
                <ng-icon
                  name="lucideSun"
                  class="mr-2"
                />
                {{ t('navigation.ThemeLight') }}
              </button>
              <button
                [checked]="theme() === 'dark'"
                hlmDropdownMenuCheckbox
                (triggered)="setTheme('dark')"
              >
                <ng-icon
                  name="lucideMoon"
                  class="mr-2"
                />
                {{ t('navigation.ThemeDark') }}
              </button>
              <button
                [checked]="theme() === 'system'"
                hlmDropdownMenuCheckbox
                (triggered)="setTheme('system')"
              >
                <ng-icon
                  name="lucideMonitor"
                  class="mr-2"
                />
                {{ t('navigation.ThemeSystem') }}
              </button>
            </hlm-dropdown-menu>
          </ng-template>
        </ng-container>
      </div>
    </header>
  `,
})
export class SiteHeader {
  // injections
  private readonly document = inject(DOCUMENT);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly transloco = inject(TranslocoService);
  private readonly langService = inject(LangService);
  private readonly themePaletteService = inject(ThemePaletteService);
  private readonly tokenStore = inject(TokenStore);
  private readonly authentication = inject(AuthenticationService);
  private readonly router = inject(Router);
  protected readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);

  // signals
  // Derived from Transloco so a language set elsewhere (e.g. the profile preference) shows up.
  readonly currentLang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });
  readonly langs = this.langService.panel;
  readonly isFullscreen = signal(false);
  readonly theme = signal<Theme>((localStorage.getItem('theme') as Theme) ?? 'system');

  // palette
  readonly palettes = this.themePaletteService.palettes;
  readonly activePalette = this.themePaletteService.palette;
  // Build-time flag: the palette selector is shown in dev/staging, hidden in prod.
  readonly showPaletteSelector = environment.appearance?.themeSelector ?? false;

  // public variables
  readonly breadcrumbs = this.breadcrumbService.items;
  // Derived from the ACTIVE access token's actor claim (design D8) — never from the stash, so a
  // stale/hand-edited stash can never make the indicator lie.
  readonly isImpersonating = this.tokenStore.isImpersonating;

  protected readonly themeIcon = () => {
    switch (this.theme()) {
      case 'light':
        return 'lucideSun';
      case 'dark':
        return 'lucideMoon';
      default:
        return 'lucideMonitor';
    }
  };

  constructor() {
    this.applyTheme(this.theme());

    this.document.addEventListener('fullscreenchange', () => {
      this.isFullscreen.set(!!this.document.fullscreenElement);
    });
  }

  /** Opens the chapter that documents the current screen; with none, the panel opens to search. */
  openHelp(): void {
    const chapterId = this.manual.chapterForRoute(this.router.url);
    if (chapterId) this.manualHelp.openHelp(chapterId);
    else this.manualHelp.openSearch();
  }

  setLang(lang: string) {
    this.transloco.setActiveLang(lang);
  }

  toggleFullscreen() {
    if (this.document.fullscreenElement) {
      this.document.exitFullscreen();
    } else {
      this.document.documentElement.requestFullscreen();
    }
  }

  setTheme(theme: Theme) {
    this.theme.set(theme);
    localStorage.setItem('theme', theme);
    this.applyTheme(theme);
  }

  setPalette(id: string): void {
    this.themePaletteService.set(id);
  }

  endImpersonation(): void {
    this.authentication.stopImpersonation().subscribe((ended) => {
      if (ended) {
        toast.success(this.transloco.translate('navigation.Impersonation.EndedNotice'));
        return;
      }

      // C10: the rollback did NOT happen — there is no stashed operator session behind the live
      // impersonation credential (another tab signed out, or the stash entry was removed). Claiming
      // "you are back in your own session" here would be a success message for a no-op, with the
      // indicator still visible and every request still carrying the target's token. With nothing
      // to return to, this IS the end of the session — the same outcome the expiry path takes.
      toast.info(this.transloco.translate('navigation.Impersonation.NoStashedSessionNotice'));
      this.authentication.signOut().subscribe({
        next: () => void this.router.navigate(['/auth/sign-in']),
        error: () => void this.router.navigate(['/auth/sign-in']),
      });
    });
  }

  private applyTheme(theme: Theme) {
    const root = this.document.documentElement;
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    } else {
      root.classList.toggle('dark', theme === 'dark');
    }
  }
}
