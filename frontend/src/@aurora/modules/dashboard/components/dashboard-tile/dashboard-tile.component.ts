import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical, lucideRefreshCw, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { isRefreshable } from '../../../widget/refreshable-widget';

// ── Constants ─────────────────────────────────────────────────────────────────

/**
 * Refresh cooldown (ms): how long the refresh icon spins and stays disabled after a click.
 * Throttles redundant refreshes and guarantees a minimum feedback window.
 */
export const REFRESH_COOLDOWN_MS = 3000;

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Tile chrome for a dashboard widget. Renders a header row (drag handle + title
 * on the left; refresh + close on the right) and projects the widget content below.
 *
 * Design decisions:
 * - Header is in document flow (flex row), NOT absolute-positioned — controls no
 *   longer overlap the widget content.
 * - Drag handle (`au-widget-drag-handle`) + close button: ONLY in edit mode.
 * - Refresh button: ONLY in normal/use mode AND only when the projected instance
 *   satisfies `RefreshableWidget` (D2 — interface check, not a declaration flag).
 * - Title is passed by the host page (already translated) and shown ALWAYS.
 * - Widget content is projected via `<ng-content>` — completely separate from
 *   the chrome.
 *
 * The tile discovers the live widget instance itself, from the projected
 * `NgComponentOutlet` (`contentChild`), so the host page does NOT need to track a
 * reactive map of instances (which caused an infinite render loop under gridster).
 * The optional `[widgetInstance]` input remains as a fallback / test seam.
 *
 * @example
 * ```html
 * <au-dashboard-tile
 *   [editMode]="editMode()"
 *   [title]="titleFor(item.id)"
 *   (delete)="removeWidget(item.id)"
 * >
 *   <ng-container [ngComponentOutlet]="widgetComponent" />
 * </au-dashboard-tile>
 * ```
 */
@Component({
  selector: 'au-dashboard-tile',
  imports: [NgIcon, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideGripVertical, lucideRefreshCw, lucideX })],
  host: {
    // `h-full` makes the tile fill the gridster cell. Without it the tile sizes to its content,
    // so the projected widget's `h-full`/`flex-1` chain resolves to height 0 — echarts then
    // initialises on a zero-height host and logs "Can't get DOM width or height".
    // `relative` anchors the optional background watermark; `isolate` makes the tile its
    // OWN stacking context so the watermark's negative z-index sits above the tile's bg-card
    // (without isolate, -z-10 falls to the grid cell's context and hides behind the opaque card).
    class: 'relative isolate flex h-full flex-col overflow-hidden rounded-lg border bg-card',
  },
  template: `
    <!-- Background watermark: the widget's associated icon, oversized and translucent,
         anchored to the left and bleeding off-edge (clipped by the host's overflow-hidden).
         Spans the FULL tile surface — it sits behind both the header and the content because
         it is a negative-z sibling, so the header is no longer a white band over it.
         Decorative only: aria-hidden + pointer-events-none keep it out of the a11y tree and
         from intercepting drag/click. Opt-in: rendered only when a watermark URL is provided
         (today, stat/KPI tiles via defineStatWidget). -->
    @if (watermarkBackground(); as bg) {
      <div
        aria-hidden="true"
        class="pointer-events-none absolute top-1/2 -left-8 -z-10 size-48 -translate-y-1/2 bg-contain bg-left bg-no-repeat opacity-[0.1]"
        [style.background-image]="bg"
      ></div>
    }

    <!-- Header row: drag handle + title (left) | refresh + close (right).
         Fixed min-height so the header is the SAME height whether or not the
         refresh/close icon buttons are present (e.g. a non-refreshable widget in
         normal mode shows only the title but keeps the same header footprint). -->
    <div class="flex min-h-10 items-center gap-1 px-3">
      <!-- Drag handle — always in the DOM so its appearance animates: it collapses to width 0
           (and fades) in view mode, so the title slides in/out softly instead of jumping.
           MUST keep au-widget-drag-handle for gridstack's drag handle. -->
      <div
        class="shrink-0 overflow-hidden transition-all duration-200"
        [class.w-9]="editMode()"
        [class.w-0]="!editMode()"
        [class.opacity-0]="!editMode()"
      >
        <button
          data-testid="drag-handle"
          [attr.tabindex]="editMode() ? null : -1"
          aria-label="Drag widget"
          type="button"
          class="au-widget-drag-handle text-muted-foreground -ml-1 cursor-grab"
          hlmBtn
          variant="ghost"
          size="icon"
        >
          <ng-icon
            name="lucideGripVertical"
            class="size-4"
          />
        </button>
      </div>

      <!-- Widget title — always visible -->
      <span class="text-foreground min-w-0 flex-1 truncate text-sm font-medium">
        {{ title() }}
      </span>

      <!-- Refresh button — normal mode + refreshable instance only.
           On click the icon spins for a fixed cooldown (REFRESH_COOLDOWN_MS) during which the
           button is disabled: this throttles redundant refreshes, guarantees a minimum visual
           feedback window, and reads as "busy". motion-reduce:animate-none honours users who
           prefer reduced motion (the cooldown still applies — only the spin is suppressed). -->
      @if (!editMode() && isWidgetRefreshable()) {
        <button
          data-testid="refresh-btn"
          aria-label="Refresh widget"
          type="button"
          class="text-muted-foreground shrink-0"
          [disabled]="refreshing()"
          hlmBtn
          variant="ghost"
          size="icon"
          (click)="onRefresh()"
        >
          <ng-icon
            name="lucideRefreshCw"
            class="size-4 motion-reduce:animate-none"
            [class.animate-spin]="refreshing()"
          />
        </button>
      }

      <!-- Close button — edit mode only -->
      @if (editMode()) {
        <button
          data-testid="delete-btn"
          aria-label="Remove widget"
          type="button"
          class="text-destructive shrink-0"
          hlmBtn
          variant="ghost"
          size="icon"
          (click)="delete.emit()"
        >
          <ng-icon
            name="lucideX"
            class="size-4"
          />
        </button>
      }
    </div>

    <!-- Widget content — the ONLY region that scrolls. min-h-0 lets this flex
         child shrink below its content height so overflow-auto actually engages
         (without it a flex item defaults to min-height:auto and never scrolls). -->
    <div class="min-h-0 flex-1 overflow-auto p-2">
      <ng-content />
    </div>

    <!-- Fixed footer slot (e.g. the drill-down "Ver más →" link). A flex sibling
         of the scroll region, so it stays put while the body scrolls. empty:hidden
         collapses it for tiles that project no footer, reserving zero space. -->
    <div class="shrink-0 px-2 pb-2 empty:hidden">
      <ng-content select="[tile-footer]" />
    </div>
  `,
})
export class AuDashboardTile {
  // ── Inputs ──────────────────────────────────────────────────────────────────

  /**
   * When `true`, shows drag handle + delete button and hides refresh.
   * When `false`, shows refresh button (if widget is refreshable).
   */
  readonly editMode = input<boolean>(false);

  /**
   * The widget title, already translated by the host page.
   * Displayed in the header row at all times.
   */
  readonly title = input<string>('');

  /**
   * Optional URL of an icon painted as a translucent, full-surface background watermark.
   * When absent (the default), no watermark is rendered. The dashboard supplies it from the
   * widget def's `watermarkIconUrl`, so only opted-in archetypes (stat/KPI tiles) show one.
   */
  readonly watermarkUrl = input<string | null>(null);

  /**
   * Optional explicit widget instance. Normally the tile discovers the instance itself from the
   * projected `NgComponentOutlet` (see `projectedOutlet` below); this input is a fallback for
   * callers that mount the widget some other way (and for unit tests that have no real outlet).
   * When set, it takes precedence over the projected outlet.
   */
  readonly widgetInstance = input<object | null>(null);

  // ── Content queries ───────────────────────────────────────────────────────────

  /**
   * The widget's `NgComponentOutlet` projected into the tile via `<ng-content />`.
   *
   * The dashboard page renders each widget with `<ng-container [ngComponentOutlet]="…" />`
   * INSIDE the tile, so the outlet is content-projected here. We read its `componentInstance`
   * to run the `RefreshableWidget` capability check locally — instead of the page tracking a
   * reactive map of instances (which looped: gridster mutates the DOM every change-detection
   * tick, so a render-written instance signal never stabilized → NG0103).
   *
   * `contentChild` is a signal query: it changes only when the projected node set changes
   * (the widget mounts/unmounts), NOT on every change-detection tick — so reading it cannot
   * reintroduce the render loop.
   */
  private readonly projectedOutlet = contentChild(NgComponentOutlet);

  // ── DI ────────────────────────────────────────────────────────────────────────

  private readonly _destroyRef = inject(DestroyRef);

  // ── Outputs ─────────────────────────────────────────────────────────────────

  /** Emitted when the user clicks the delete button in edit mode. */
  readonly delete = output<void>();

  // ── Computed ─────────────────────────────────────────────────────────────────

  /**
   * The live widget instance to probe: the explicit `widgetInstance` input wins (tests,
   * non-outlet callers), otherwise the projected `NgComponentOutlet`'s `componentInstance`.
   * `componentInstance` is a plain getter, but the reactive trigger is the `projectedOutlet`
   * signal query — re-evaluated when the widget mounts, not on every change-detection tick.
   */
  private readonly resolvedInstance = computed<object | null>(() => {
    const explicit = this.widgetInstance();
    if (explicit !== null) {
      return explicit;
    }
    return this.projectedOutlet()?.componentInstance ?? null;
  });

  /** True when the resolved widget instance satisfies `RefreshableWidget`. */
  readonly isWidgetRefreshable = computed(() => isRefreshable(this.resolvedInstance()));

  /** CSS `background-image` value for the watermark, or null when no URL is provided. */
  readonly watermarkBackground = computed<string | null>(() => {
    const url = this.watermarkUrl();
    // Single-quote the url() so a double quote in the URL can't break out of the CSS value.
    // (Angular also sanitizes the STYLE context, so this is defense-in-depth.)
    return url ? `url('${url}')` : null;
  });

  // ── Refresh cooldown ──────────────────────────────────────────────────────────

  /**
   * True from the moment refresh is clicked until the cooldown elapses. Drives both the
   * icon spin and the disabled state, so a refresh can't be re-fired for REFRESH_COOLDOWN_MS.
   */
  readonly refreshing = signal(false);

  /** Handle for the in-flight cooldown timer, cleared on destroy to avoid a late signal write. */
  private _refreshTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this._destroyRef.onDestroy(() => {
      if (this._refreshTimer !== null) {
        clearTimeout(this._refreshTimer);
        this._refreshTimer = null;
      }
    });
  }

  // ── Interactions ─────────────────────────────────────────────────────────────

  onRefresh(): void {
    // Cooldown guard: ignore clicks while spinning (belt-and-suspenders with [disabled]).
    if (this.refreshing()) {
      return;
    }
    const instance = this.resolvedInstance();
    if (!isRefreshable(instance)) {
      return;
    }

    instance.refresh();
    this.refreshing.set(true);
    this._refreshTimer = setTimeout(() => {
      this.refreshing.set(false);
      this._refreshTimer = null;
    }, REFRESH_COOLDOWN_MS);
  }
}

export const AuDashboardTileImports = [AuDashboardTile] as const;
