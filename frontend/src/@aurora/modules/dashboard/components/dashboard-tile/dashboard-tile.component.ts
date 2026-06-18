import { NgComponentOutlet } from '@angular/common';
import { Component, computed, contentChild, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical, lucideRefreshCw, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { isRefreshable } from '../../shared/refreshable-widget';

// ── Component ─────────────────────────────────────────────────────────────────

/**
 * Tile chrome for a dashboard widget. Renders the drag handle, delete button,
 * and refresh button around the projected widget content.
 *
 * Design decision D6 + spec requirement:
 * - Drag handle + delete button: visible ONLY in edit mode.
 * - Refresh button: visible ONLY in normal/use mode AND only when the live
 *   component instance satisfies `RefreshableWidget` (D2 — interface check,
 *   not a declaration flag).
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
 *   (delete)="removeWidget(item.id)"
 * >
 *   <ng-container [ngComponentOutlet]="widgetComponent" />
 * </au-dashboard-tile>
 * ```
 */
@Component({
  selector: 'au-dashboard-tile',
  imports: [NgIcon, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideGripVertical, lucideRefreshCw, lucideTrash2 })],
  host: {
    // `h-full` makes the tile fill the gridster cell. Without it the tile sizes to its content,
    // so the projected widget's `h-full`/`flex-1` chain resolves to height 0 — echarts then
    // initialises on a zero-height host and logs "Can't get DOM width or height".
    class: 'relative flex h-full flex-col overflow-hidden rounded-lg border bg-card',
  },
  template: `
    <!-- Drag handle — edit mode only -->
    @if (editMode()) {
      <button
        data-testid="drag-handle"
        aria-label="Drag widget"
        type="button"
        class="au-widget-drag-handle text-muted-foreground absolute top-1 left-1 cursor-grab"
        hlmBtn
        variant="ghost"
        size="icon"
      >
        <ng-icon
          name="lucideGripVertical"
          class="size-4"
        />
      </button>
    }

    <!-- Delete button — edit mode only -->
    @if (editMode()) {
      <button
        data-testid="delete-btn"
        aria-label="Remove widget"
        type="button"
        class="text-destructive absolute top-1 right-1"
        hlmBtn
        variant="ghost"
        size="icon"
        (click)="delete.emit()"
      >
        <ng-icon
          name="lucideTrash2"
          class="size-4"
        />
      </button>
    }

    <!-- Refresh button — normal mode + refreshable instance only -->
    @if (!editMode() && isWidgetRefreshable()) {
      <button
        data-testid="refresh-btn"
        aria-label="Refresh widget"
        type="button"
        class="text-muted-foreground absolute top-1 right-1"
        hlmBtn
        variant="ghost"
        size="icon"
        (click)="onRefresh()"
      >
        <ng-icon
          name="lucideRefreshCw"
          class="size-4"
        />
      </button>
    }

    <!-- Widget content -->
    <div class="flex-1 overflow-auto p-2">
      <ng-content />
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

  // ── Interactions ─────────────────────────────────────────────────────────────

  onRefresh(): void {
    const instance = this.resolvedInstance();
    if (isRefreshable(instance)) {
      instance.refresh();
    }
  }
}

export const AuDashboardTileImports = [AuDashboardTile] as const;
