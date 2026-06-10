import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type HubApp } from '@src/src/app/aurora.types';
import { buildCardAccentStyle, buildIconFallback, resolveAppIcon } from './hub-app-card.helpers';

/**
 * Presentational card component for a single HubApp.
 * The dashboard (container) owns the data fetch; this component only renders.
 * Follows the container/presentational pattern from D4.
 *
 * Icon rendering:
 *   - When `app.icon` is a URL → renders <img src> with alt text.
 *   - When null → renders a letter avatar (first letter of app name).
 * Color accent:
 *   - When `app.color` is set → uses it as the card's top border color.
 *   - When null → falls back to `border-primary` CSS class.
 */
@Component({
  selector: 'hub-app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective, HlmCardImports],
  providers: [provideTranslocoScope('hub')],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <a
        [href]="app().url"
        target="_blank"
        rel="noopener noreferrer"
        class="block h-full focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
        [attr.aria-label]="app().name"
      >
        <div
          hlmCard
          class="flex h-full cursor-pointer flex-col gap-4 rounded-lg border-t-4 p-5 transition-shadow duration-200 hover:shadow-md"
          [class.border-primary]="!app().color"
          [style]="accentStyle()"
        >
          <!-- Icon / Avatar area -->
          <div class="flex items-center gap-3">
            @if (iconUrl()) {
              <img
                [src]="iconUrl()"
                [alt]="app().name"
                class="size-10 rounded-md object-contain"
                loading="lazy"
              />
            } @else {
              <div
                class="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-md text-lg font-bold"
                [attr.aria-hidden]="true"
              >
                {{ iconFallback() }}
              </div>
            }
            <h3 class="text-base font-semibold leading-tight">{{ app().name }}</h3>
          </div>

          <!-- Description -->
          @if (app().description) {
            <p class="text-muted-foreground line-clamp-3 grow text-sm">
              {{ app().description }}
            </p>
          } @else {
            <p class="text-muted-foreground/50 grow text-sm italic">
              {{ t('hub.dashboard.NoAppsDescription') }}
            </p>
          }

          <!-- Open link hint -->
          <span class="text-primary text-xs font-medium">{{ t('hub.dashboard.Open') }} →</span>
        </div>
      </a>
    </ng-container>
  `,
})
export class HubAppCardComponent {
  // inputs
  readonly app = input.required<HubApp>();

  // computed
  readonly iconUrl = computed(() => resolveAppIcon(this.app().icon));
  readonly iconFallback = computed(() => buildIconFallback(this.app().name));
  readonly accentStyle = computed(() => buildCardAccentStyle(this.app().color));
}
