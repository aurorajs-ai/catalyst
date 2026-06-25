import { Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideExternalLink } from '@ng-icons/lucide';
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
 *   - When `app.color` is set → uses it as the accent strip color.
 *   - When null → falls back to `bg-primary`.
 *
 * Drag handle (expanding top strip):
 *   - The top accent strip doubles as the gridstack drag handle (`.au-widget-drag-handle`)
 *     and the keyboard reorder control. At rest it is a ~5px line; on card hover OR keyboard
 *     focus it grows to ~17px and reveals three grip dots — `absolute` over an
 *     `overflow-hidden` card, so the growth overlays content and never reflows it.
 *   - The card is presentational: it cannot own the reorder state machine (no grid/item
 *     context), so it EMITS `dragHandleKeydown` and the container wires it to its reorder
 *     handler. `grabbed` is an input so the strip's `aria-pressed` reflects the move state.
 */
@Component({
  selector: 'hub-app-card',
  imports: [TranslocoDirective, NgIcon],
  providers: [provideTranslocoScope('hub'), provideIcons({ lucideExternalLink })],
  host: { class: 'block' },
  styles: `
    /* Expanding drag-handle strip. Coupled hover/focus reveal — pure CSS via the card group.
       At rest: thin line. On card hover or focus-within (keyboard): grows + reveals dots,
       overlaying content (card is overflow-hidden) so nothing reflows. */
    .hub-card-handle {
      height: 5px;
      transition: height 0.24s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .group\\/card:hover .hub-card-handle,
    .group\\/card:focus-within .hub-card-handle {
      height: 17px;
    }

    .hub-card-handle-dots {
      opacity: 0;
      transform: translateY(6px);
      transition:
        opacity 0.2s ease 0.04s,
        transform 0.24s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .group\\/card:hover .hub-card-handle-dots,
    .group\\/card:focus-within .hub-card-handle-dots {
      opacity: 1;
      transform: translateY(0);
    }

    /* While the tile is dragged, gridstack adds the ui-draggable-dragging class to the
       .grid-stack-item (an ancestor of this card). Pointer-drag drops the :hover on the
       original tile, so without this hook the strip would collapse mid-drag.
       Keep it open + dots shown for the whole drag. */
    :host-context(.ui-draggable-dragging) .hub-card-handle {
      height: 17px;
    }
    :host-context(.ui-draggable-dragging) .hub-card-handle-dots {
      opacity: 1;
      transform: translateY(0);
    }

    .hub-card-handle-dot {
      width: 3px;
      height: 3px;
      border-radius: 9999px;
      /* Contrast-safe over an arbitrary accent color: translucent dark reads on most accents. */
      background-color: rgba(0, 0, 0, 0.5);
    }

    /* Coarse pointers (touch, no hover): keep the handle usable by revealing it persistently. */
    @media (hover: none) {
      .hub-card-handle {
        height: 17px;
      }
      .hub-card-handle-dots {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `,
  template: `
    <ng-container *transloco="let t; scope: 'hub'">
      <div class="group/card relative block h-full">
        <!-- Star / favorite button — positioned absolutely, outside the nav anchor -->
        <button
          data-testid="favorite-btn"
          type="button"
          class="focus:ring-ring absolute top-5 right-5 z-10 flex size-7 items-center justify-center rounded-full text-lg transition-colors focus:ring-2 focus:outline-none"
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
          draggable="false"
        >
          <div
            class="bg-card text-card-foreground relative flex h-full cursor-pointer flex-col gap-4 overflow-hidden rounded-lg border p-5 shadow-xs transition-shadow duration-200 hover:shadow-md"
          >
            <!-- Expanding drag-handle strip — the top accent bar IS the drag handle + keyboard
                 reorder control. Lives INSIDE the card body so the body's overflow-hidden +
                 rounded-lg clips it to the rounded corners and INSIDE the border (no color
                 spilling past the tile edge). z-30 keeps it above the content; the click guard
                 stops a grab from triggering the anchor navigation. Carries the gridstack handle
                 class so pointer-drag starts from here. -->
            <div
              data-testid="drag-handle"
              tabindex="0"
              role="button"
              class="au-widget-drag-handle hub-card-handle absolute inset-x-0 top-0 z-30 flex cursor-grab items-center justify-center gap-1 overflow-hidden active:cursor-grabbing"
              [style.background-color]="app().color || null"
              [attr.aria-label]="t('hub.launchpad.DragHandle') + ': ' + app().name"
              [attr.aria-pressed]="grabbed()"
              [class.bg-primary]="!app().color"
              (keydown)="onHandleKeydown($event)"
              (click)="onHandleClick($event)"
            >
              <div class="hub-card-handle-dots flex items-center gap-1">
                <span
                  class="hub-card-handle-dot"
                  [attr.aria-hidden]="true"
                ></span>
                <span
                  class="hub-card-handle-dot"
                  [attr.aria-hidden]="true"
                ></span>
                <span
                  class="hub-card-handle-dot"
                  [attr.aria-hidden]="true"
                ></span>
              </div>
            </div>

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

            <!-- Open hint — external-link icon, bottom-right (mirrors the favorite star).
                 The whole card is the open-link anchor; this icon is a decorative affordance. -->
            <ng-icon
              name="lucideExternalLink"
              class="text-muted-foreground group-hover/card:text-primary absolute right-5 bottom-5 text-lg transition-colors"
              [attr.aria-hidden]="true"
            />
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
  /** Whether this card's tile is currently grabbed for keyboard reorder (drives aria-pressed). */
  readonly grabbed = input<boolean>(false);

  // outputs
  readonly favoriteToggle = output<HubApp>();
  /**
   * Emitted on the drag-handle strip's keydown. The card is presentational and has no grid/item
   * context, so the container handles the reorder state machine with the raw event.
   */
  readonly dragHandleKeydown = output<KeyboardEvent>();

  // computed
  readonly iconUrl = computed(() => resolveAppIcon(this.app().icon));
  readonly iconFallback = computed(() => buildIconFallback(this.app().name));

  onStarClick(event: Event): void {
    event.stopPropagation();
    this.favoriteToggle.emit(this.app());
  }

  onHandleKeydown(event: KeyboardEvent): void {
    this.dragHandleKeydown.emit(event);
  }

  /**
   * The drag handle lives inside the open-link anchor (so the card's overflow-hidden clips the
   * accent strip to the rounded corners). A plain click on the handle would bubble to the anchor
   * and navigate — block it. A real pointer drag is handled by gridstack and never fires a click.
   */
  onHandleClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
  }
}
