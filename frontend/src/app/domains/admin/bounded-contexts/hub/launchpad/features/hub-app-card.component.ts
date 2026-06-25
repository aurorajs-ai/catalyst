import { Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type HubApp } from '@src/src/app/aurora.types';
import { buildIconFallback, resolveAppIcon } from './hub-app-card.helpers';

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
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('hub')],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <div class="relative block h-full">
        <!-- Star / favorite button — positioned absolutely, outside the nav anchor -->
        <button
          data-testid="favorite-btn"
          type="button"
          class="focus:ring-ring absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full text-lg transition-colors focus:ring-2 focus:outline-none"
          [attr.aria-pressed]="isFavorite()"
          [attr.aria-label]="
            isFavorite() ? t('hub.launchpad.Unfavorite') : t('hub.launchpad.Favorite')
          "
          [class.text-yellow-400]="isFavorite()"
          [class.text-muted-foreground]="!isFavorite()"
          (click)="onStarClick($event)"
        >
          {{ isFavorite() ? '★' : '☆' }}
        </button>

        <a
          class="focus:ring-ring block h-full rounded-lg focus:ring-2 focus:ring-offset-2 focus:outline-none"
          [attr.aria-label]="app().name"
          [href]="app().url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div
            class="bg-card text-card-foreground relative flex h-full cursor-pointer flex-col gap-4 overflow-hidden rounded-lg border p-5 shadow-xs transition-shadow duration-200 hover:shadow-md"
          >
            <!-- Top color accent strip — internal bar clipped to the card radius by the
                 card's overflow-hidden, so corners stay clean. Single 1px uniform border all
                 sides (no hlmCard ring — the ring+border doubled up and thickened the corners). -->
            <div
              class="absolute inset-x-0 top-0 h-1"
              [style.background-color]="app().color || null"
              [attr.aria-hidden]="true"
              [class.bg-primary]="!app().color"
            ></div>

            <!-- Icon / Avatar area -->
            <div class="flex items-center gap-3">
              @if (iconUrl()) {
                <img
                  class="size-10 rounded-md object-contain"
                  [src]="iconUrl()"
                  [alt]="app().name"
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
              <h3 class="text-base leading-tight font-semibold">{{ app().name }}</h3>
            </div>

            <!-- Description -->
            @if (app().description) {
              <p class="text-muted-foreground line-clamp-3 grow text-sm">
                {{ app().description }}
              </p>
            } @else {
              <p class="text-muted-foreground/50 grow text-sm italic">
                {{ t('hub.launchpad.NoAppsDescription') }}
              </p>
            }

            <!-- Open link hint -->
            <span class="text-primary text-xs font-medium">{{ t('hub.launchpad.Open') }} →</span>
          </div>
        </a>
      </div>
    </ng-container>
  `,
})
export class HubAppCardComponent {
  // inputs
  readonly app = input.required<HubApp>();
  readonly isFavorite = input<boolean>(false);

  // outputs
  readonly favoriteToggle = output<HubApp>();

  // computed
  readonly iconUrl = computed(() => resolveAppIcon(this.app().icon));
  readonly iconFallback = computed(() => buildIconFallback(this.app().name));

  onStarClick(event: Event): void {
    event.stopPropagation();
    this.favoriteToggle.emit(this.app());
  }
}
