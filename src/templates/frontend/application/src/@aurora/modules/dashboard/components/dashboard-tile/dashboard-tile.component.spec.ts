/**
 * Tests for `<au-dashboard-tile>` — tile chrome with header row.
 *
 * Scenarios:
 *   1. In EDIT mode: drag handle is visible, delete button is visible, refresh is hidden.
 *   2. In NORMAL mode + NON-refreshable: drag handle hidden, delete hidden, refresh hidden.
 *   3. In NORMAL mode + REFRESHABLE: drag handle hidden, delete hidden, refresh visible.
 *   4. Clicking the refresh button calls `refresh()` on the component instance (only for
 *      refreshable, normal mode).
 *   5. Clicking delete emits the `delete` output.
 *   6. Title is rendered in the header in every mode.
 *   7. Delete button renders the lucideX icon (not lucideTrash2).
 *
 * Every assertion FAILS if the visibility logic is inverted or the wrong control appears.
 */
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AuDashboardTile, REFRESH_COOLDOWN_MS } from './dashboard-tile.component';

// ── Fixtures ──────────────────────────────────────────────────────────────────

interface MockWidget {
  refresh?: () => void;
}

function makeRefreshable(): MockWidget {
  return { refresh: vi.fn() };
}

function makeNonRefreshable(): MockWidget {
  return {};
}

// ── Host harness ──────────────────────────────────────────────────────────────

@Component({
  template: `
    <au-dashboard-tile
      [editMode]="editMode()"
      [title]="title()"
      [widgetInstance]="widgetInstance()"
      [watermarkUrl]="watermarkUrl()"
      (delete)="onDelete()"
    />
  `,
  imports: [AuDashboardTile],
})
class HostComponent {
  readonly editMode = signal(false);
  readonly title = signal('Test Widget');
  readonly widgetInstance = signal<object | null>(null);
  readonly watermarkUrl = signal<string | null>(null);
  deleted = false;

  onDelete(): void {
    this.deleted = true;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function setup(editMode: boolean, instance: object | null, title = 'Test Widget') {
  TestBed.configureTestingModule({ imports: [HostComponent] });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.componentInstance.editMode.set(editMode);
  fixture.componentInstance.widgetInstance.set(instance);
  fixture.componentInstance.title.set(title);
  fixture.detectChanges();
  return fixture;
}

const queryDragHandle = (f: ReturnType<typeof setup>) =>
  f.debugElement.query(By.css('[data-testid="drag-handle"]'));
const queryDeleteBtn = (f: ReturnType<typeof setup>) =>
  f.debugElement.query(By.css('[data-testid="delete-btn"]'));
const queryRefreshBtn = (f: ReturnType<typeof setup>) =>
  f.debugElement.query(By.css('[data-testid="refresh-btn"]'));
// The drag handle is ALWAYS in the DOM so its show/hide animates; in view mode its wrapper
// collapses (w-0 + opacity-0) so the title slides softly. "Hidden" = collapsed, not absent.
const dragHandleCollapsed = (f: ReturnType<typeof setup>) =>
  queryDragHandle(f)?.parent?.classes['opacity-0'] === true;

// ── 1. Edit mode: drag + delete visible, refresh hidden ───────────────────────

describe('AuDashboardTile — edit mode', () => {
  it('shows the drag handle in edit mode', () => {
    const fixture = setup(true, makeNonRefreshable());
    // Present and expanded (not collapsed) in edit mode.
    expect(queryDragHandle(fixture)).not.toBeNull();
    expect(dragHandleCollapsed(fixture)).toBe(false);
  });

  it('shows the delete button in edit mode', () => {
    const fixture = setup(true, makeNonRefreshable());
    expect(queryDeleteBtn(fixture)).not.toBeNull();
  });

  it('hides the refresh button in edit mode even for a refreshable widget', () => {
    const fixture = setup(true, makeRefreshable());
    // Refresh is a USE-mode affordance; it must not appear during edit mode.
    expect(queryRefreshBtn(fixture)).toBeNull();
  });
});

// ── 2. Normal mode + non-refreshable: all chrome hidden except content ────────

describe('AuDashboardTile — normal mode, non-refreshable', () => {
  it('collapses the drag handle in normal mode', () => {
    const fixture = setup(false, makeNonRefreshable());
    expect(dragHandleCollapsed(fixture)).toBe(true);
  });

  it('hides the delete button in normal mode', () => {
    const fixture = setup(false, makeNonRefreshable());
    expect(queryDeleteBtn(fixture)).toBeNull();
  });

  it('hides the refresh button when the widget is not refreshable', () => {
    const fixture = setup(false, makeNonRefreshable());
    expect(queryRefreshBtn(fixture)).toBeNull();
  });
});

// ── 3. Normal mode + refreshable: refresh visible ─────────────────────────────

describe('AuDashboardTile — normal mode, refreshable widget', () => {
  it('shows the refresh button in normal mode for a refreshable widget', () => {
    const fixture = setup(false, makeRefreshable());
    // If isRefreshable check is missing → refresh never appears → FAILS.
    expect(queryRefreshBtn(fixture)).not.toBeNull();
  });

  it('collapses the drag handle even when widget is refreshable', () => {
    const fixture = setup(false, makeRefreshable());
    expect(dragHandleCollapsed(fixture)).toBe(true);
  });
});

// ── 4. Clicking refresh calls widget.refresh() ────────────────────────────────

describe('AuDashboardTile — refresh interaction', () => {
  it('calls refresh() on the widget instance when the refresh button is clicked', () => {
    const instance = makeRefreshable();
    const fixture = setup(false, instance);

    queryRefreshBtn(fixture)!.nativeElement.click();
    fixture.detectChanges();

    // If click handler were missing, spy would not be called → FAILS.
    expect(instance.refresh).toHaveBeenCalledTimes(1);
  });

  it('throttles refresh during the cooldown: a second click within 3s is a no-op', () => {
    vi.useFakeTimers();
    try {
      const instance = makeRefreshable();
      const fixture = setup(false, instance);
      const btn = queryRefreshBtn(fixture)!.nativeElement as HTMLButtonElement;

      btn.click();
      fixture.detectChanges();
      expect(instance.refresh).toHaveBeenCalledTimes(1);
      // Disabled + spinning during the cooldown.
      expect(btn.disabled).toBe(true);
      expect(queryRefreshBtn(fixture)!.nativeElement.querySelector('ng-icon')?.className).toContain(
        'animate-spin',
      );

      // A click 1s later is ignored (still in cooldown).
      vi.advanceTimersByTime(1000);
      btn.click();
      fixture.detectChanges();
      expect(instance.refresh).toHaveBeenCalledTimes(1);

      // After the full cooldown elapses, the button re-enables and refresh fires again.
      vi.advanceTimersByTime(REFRESH_COOLDOWN_MS);
      fixture.detectChanges();
      expect(btn.disabled).toBe(false);
      btn.click();
      fixture.detectChanges();
      expect(instance.refresh).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ── 5. Clicking delete emits the output ───────────────────────────────────────

describe('AuDashboardTile — delete interaction', () => {
  it('emits the delete output when the delete button is clicked', () => {
    const fixture = setup(true, makeNonRefreshable());

    queryDeleteBtn(fixture)!.nativeElement.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.deleted).toBe(true);
  });
});

// ── 6. Title is rendered in the header in every mode ──────────────────────────

describe('AuDashboardTile — title', () => {
  it('renders the title text in normal mode', () => {
    const fixture = setup(false, makeNonRefreshable(), 'My Widget Title');
    const text = fixture.nativeElement.textContent as string;
    // Title must always be present — if the [title] binding or the span were
    // missing, this would fail.
    expect(text).toContain('My Widget Title');
  });

  it('renders the title text in edit mode', () => {
    const fixture = setup(true, makeNonRefreshable(), 'Edit Mode Title');
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Edit Mode Title');
  });
});

// ── 7. Delete button uses lucideX icon ────────────────────────────────────────

describe('AuDashboardTile — delete button icon', () => {
  it('delete button uses the lucideX icon (not lucideTrash2)', () => {
    const fixture = setup(true, makeNonRefreshable());
    const deleteBtn = queryDeleteBtn(fixture);
    expect(deleteBtn).not.toBeNull();

    // ng-icon sets [name] which resolves to a data attribute on the rendered svg.
    // The easiest check: the icon element has name="lucideX".
    const icon = deleteBtn!.nativeElement.querySelector('ng-icon');
    expect(icon?.getAttribute('name')).toBe('lucideX');
  });
});

// ── 8. Background watermark (full-surface, opt-in) ────────────────────────────

const queryWatermark = (f: ReturnType<typeof setup>) =>
  f.debugElement.query(By.css('[aria-hidden="true"].pointer-events-none'));

describe('AuDashboardTile — background watermark', () => {
  it('renders no watermark when no watermarkUrl is provided', () => {
    const fixture = setup(false, makeNonRefreshable());
    expect(queryWatermark(fixture)).toBeNull();
  });

  it('paints the watermarkUrl as a decorative background-image when provided', () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.watermarkUrl.set('https://example.com/icon.svg');
    fixture.detectChanges();

    const watermark = queryWatermark(fixture);
    expect(watermark).not.toBeNull();
    // Decorative: kept out of the a11y tree and never intercepts drag/click.
    expect(watermark!.nativeElement.getAttribute('aria-hidden')).toBe('true');
    expect(watermark!.nativeElement.style.backgroundImage).toContain(
      'https://example.com/icon.svg',
    );
  });
});
