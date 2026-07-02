import { Component, input, output } from '@angular/core';
import type { ReportDefinition } from '@aurora';
import { FAVORITES_COLOR } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBarChart2, lucideClock, lucideStar, lucideTableProperties } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmHoverCardImports } from '@spartan-ng/helm/hover-card';
import { categoryColorFromReport } from './report-catalog-logic';

const numFmt = new Intl.NumberFormat('es-ES');

/**
 * Presentational item card for the report catalog list (BUG-1 fix).
 *
 * Owning `hlmHoverCard` here (instead of in a root-level ng-template) ensures
 * that `hlmHoverCardTrigger` is a real DOM descendant of the `hlmHoverCard`
 * injection context. The previous root-template approach caused NG0201:
 * "No provider found for _BrnHoverCardContentService" because ngTemplateOutlet
 * uses the declaration-site injector (component root), not the insertion-site.
 *
 * Inputs:  report, selected, favorite
 * Outputs: select (void), toggleFavorite (MouseEvent)
 */
@Component({
  selector: 'app-report-catalog-item',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmHoverCardImports],
  providers: [
    provideTranslocoScope('reporting'),
    provideIcons({
      lucideStar,
      lucideBarChart2,
      lucideTableProperties,
      lucideClock,
    }),
  ],
  styles: `
    /* Solid gold star when favorited — lucide svgs carry fill="none" as a
       presentation attribute, which beats inherited CSS fill; target the svg.
       ::ng-deep needed: ng-icon injects the svg at runtime, so it lacks the
       emulated-encapsulation scoping attribute. */
    .star-filled ::ng-deep svg {
      fill: currentColor;
    }
  `,
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <div
        role="listitem"
        class="relative mb-0.5"
        hlmHoverCard
      >
        <!--
          Row wrapper carries the selection/hover surface so the grey rounded
          background spans the WHOLE row (card + star), like the reference.
          Selected accent = inset box-shadow that follows the rounded corner
          (the curved left accent of the reference design, handoff §2.2).
        -->
        <div
          class="hover:bg-accent/60 flex items-stretch rounded-[10px]"
          [style.box-shadow]="selected() ? 'inset 2px 0 0 ' + categoryColor() : ''"
          [class.bg-accent]="selected()"
        >
          <!-- ── Main card button ──────────────────────────────── -->
          <button
            class="focus-visible:ring-ring min-w-0 flex-1 rounded-[10px] p-2.5 text-left focus-visible:ring-2 focus-visible:outline-none"
            [attr.aria-current]="selected() ? 'true' : null"
            [attr.aria-label]="t('reporting.OpenReport', { name: report().name })"
            (click)="select.emit()"
          >
            <!-- Row 1: icon (hover trigger) + name -->
            <div class="flex items-center gap-2.5">
              <div
                class="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
                [style.background-color]="categoryColor() + '21'"
                [showDelay]="320"
                [hideDelay]="160"
                hlmHoverCardTrigger
              >
                <ng-icon
                  name="lucideBarChart2"
                  aria-hidden="true"
                  class="size-[18px]"
                  [style.color]="categoryColor()"
                />
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-[15px] leading-tight font-semibold">
                  {{ report().name }}
                </div>
                <!-- Meta line — color dot + rows + updated -->
                <div class="mt-0.5 flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    class="inline-block size-[6px] shrink-0 rounded-full"
                    [style.background-color]="categoryColor()"
                  ></span>
                  <span
                    class="text-muted-foreground flex min-w-0 items-center gap-1 truncate text-[12.5px] tabular-nums"
                  >
                    @if (report().lastRowCount != null) {
                      {{ formatNum(report().lastRowCount!) }} {{ t('reporting.RowsUnit') }}
                    }
                    @if (report().lastRowCount != null && report().lastRunAt) {
                      <span aria-hidden="true">·</span>
                    }
                    @if (report().lastRunAt) {
                      {{ relative(report().lastRunAt, t) }}
                    }
                  </span>
                </div>
              </div>
            </div>
          </button>

          <!-- ── Star / favorite button — solid gold when favorited ── -->
          <button
            class="focus-visible:ring-ring shrink-0 self-center rounded-md p-1.5 pr-2.5 focus-visible:ring-2 focus-visible:outline-none"
            [attr.aria-label]="
              favorite() ? t('reporting.ToggleFavoriteRemove') : t('reporting.ToggleFavoriteAdd')
            "
            [attr.aria-pressed]="favorite()"
            (click)="toggleFavorite.emit($event)"
          >
            <ng-icon
              name="lucideStar"
              class="size-[17px]"
              [style.color]="favorite() ? favColor : ''"
              [class.star-filled]="favorite()"
              [class.text-muted-foreground]="!favorite()"
            />
          </button>
        </div>

        <!-- ── HoverCard popover ──────────────────────────────── -->
        <ng-template hlmHoverCardPortal>
          <!--
            [animation-fill-mode:forwards] on the closed state kills the exit
            flicker: brain destroys the overlay animationDelay(100ms) AFTER
            setting state=closed, and helm's animate-out also lasts 100ms — if
            the animation finishes a frame before the detach, the card snaps
            back to opacity 1 for that frame. fill-mode:forwards pins it at the
            faded-out end state until the overlay is actually removed.
          -->
          <div
            class="bg-popover border-border w-[296px] rounded-xl border p-4 data-[state=closed]:[animation-fill-mode:forwards]"
            hlmHoverCardContent
            style="box-shadow: 0 16px 44px rgba(0,0,0,.28)"
          >
            <div class="mb-2 flex items-center gap-2">
              <div
                class="flex size-9 shrink-0 items-center justify-center rounded-lg"
                [style.background-color]="categoryColor() + '21'"
              >
                <ng-icon
                  name="lucideBarChart2"
                  aria-hidden="true"
                  class="size-[18px]"
                  [style.color]="categoryColor()"
                />
              </div>
              <span class="text-[13.5px] font-semibold">{{ report().name }}</span>
            </div>
            <span
              class="mb-3 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold"
              [style.background-color]="categoryColor() + '21'"
              [style.color]="categoryColor()"
            >
              {{ report().category?.name }}
            </span>
            <p class="text-muted-foreground mb-3 text-[12.5px] leading-[1.55]">
              {{ report().description }}
            </p>
            <hr class="border-border mb-3" />
            <div class="grid grid-cols-2 gap-2 text-[12px]">
              <div>
                <span class="text-muted-foreground block">
                  {{ t('reporting.HeaderFrequency') }}
                </span>
                <p class="font-medium">{{ report().updateFrequency ?? '—' }}</p>
              </div>
              <div>
                <span class="text-muted-foreground block">
                  {{ t('reporting.HeaderRows') }}
                </span>
                <p class="font-medium">
                  {{ report().lastRowCount != null ? formatNum(report().lastRowCount!) : '—' }}
                </p>
              </div>
              <div class="col-span-2">
                <span class="text-muted-foreground block">
                  {{ t('reporting.HeaderUpdated') }}
                </span>
                <p class="font-medium">{{ relative(report().lastRunAt, t) || '—' }}</p>
              </div>
            </div>
          </div>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ReportCatalogItemComponent {
  // ── Inputs ────────────────────────────────────────────────────────────────
  readonly report = input.required<ReportDefinition>();
  readonly selected = input<boolean>(false);
  readonly favorite = input<boolean>(false);

  // ── Outputs ───────────────────────────────────────────────────────────────
  readonly select = output<void>();
  readonly toggleFavorite = output<MouseEvent>();

  // ── Brand constant ────────────────────────────────────────────────────────
  protected readonly favColor = FAVORITES_COLOR;

  // ── Helpers ───────────────────────────────────────────────────────────────

  protected categoryColor(): string {
    return categoryColorFromReport(this.report());
  }

  protected formatNum(n: number): string {
    return numFmt.format(n);
  }

  /**
   * Relative time using transloco params for i18n correctness.
   * `t` is the transloco translate function from the template context.
   */
  protected relative(
    isoDate: string | undefined,
    t: (key: string, params?: object) => string,
  ): string {
    if (!isoDate) return '';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return t('reporting.RelativeMinutes', { count: diffMin });
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return t('reporting.RelativeHours', { count: diffH });
    const diffD = Math.floor(diffH / 24);
    return t('reporting.RelativeDays', { count: diffD });
  }
}
