import { Component, computed, input, output } from '@angular/core';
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
 * @example
 * ```html
 * <au-dashboard-tile
 *   [editMode]="editMode()"
 *   [widgetInstance]="widgetRef?.instance ?? null"
 *   (delete)="removeWidget(item.id)"
 * >
 *   <!-- widget content rendered here -->
 * </au-dashboard-tile>
 * ```
 */
@Component({
  selector: 'au-dashboard-tile',
  imports: [NgIcon, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideGripVertical, lucideRefreshCw, lucideTrash2 })],
  host: {
    class: 'relative flex flex-col overflow-hidden rounded-lg border bg-card',
  },
  template: `
    <!-- Drag handle — edit mode only -->
    @if (editMode()) {
      <button
        data-testid="drag-handle"
        aria-label="Drag widget"
        type="button"
        class="cdkDragHandle text-muted-foreground absolute top-1 left-1 cursor-grab"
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
   * The live widget component instance. The tile chrome checks whether it
   * satisfies `RefreshableWidget` to decide if the refresh button is shown.
   * Pass `null` while the component is not yet mounted.
   */
  readonly widgetInstance = input<object | null>(null);

  // ── Outputs ─────────────────────────────────────────────────────────────────

  /** Emitted when the user clicks the delete button in edit mode. */
  readonly delete = output<void>();

  // ── Computed ─────────────────────────────────────────────────────────────────

  /** True when the current widget instance satisfies `RefreshableWidget`. */
  readonly isWidgetRefreshable = computed(() => isRefreshable(this.widgetInstance()));

  // ── Interactions ─────────────────────────────────────────────────────────────

  onRefresh(): void {
    const instance = this.widgetInstance();
    if (isRefreshable(instance)) {
      instance.refresh();
    }
  }
}

export const AuDashboardTileImports = [AuDashboardTile] as const;
