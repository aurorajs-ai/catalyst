/**
 * Tests for the dashboard page component (task 6.1) and its orchestration helpers.
 *
 * Strategy (mirrors `dashboard.helpers.spec.ts`): angular-gridster2 cannot mount in JSDOM
 * (NG0103 with the zoneless provider), so the page's orchestration is extracted into the
 * pure functions in `dashboard.orchestration.ts` and tested directly here. The component
 * itself is exercised through its PUBLIC methods with `LayoutService` mocked and the child
 * grid/tile components overridden to inert stubs — no real gridster, no real Apollo.
 *
 * Each test is written to FAIL if the logic it covers regresses:
 *   - 6.1 Renders persisted items at their geometry (resolveLayoutItems + load flow)
 *   - 6.1 Skips items whose widgetId does not resolve to a visible widget
 *   - 6.1 Adding a widget creates an item with the widget's DEFAULT span at a free position
 *   - 6.1 After a successful save, the page keeps the layout and does NOT re-fetch
 */
import '@angular/compiler';
import { signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AURORA_WIDGET,
  CurrentAccountService,
  type AuroraWidgetDef,
  type DashboardGridItem,
} from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, throwError } from 'rxjs';
import type { DashboardLayout, DashboardLayoutItem } from '../layout';
import { LayoutService } from '../layout';
import DashboardComponent from './dashboard.component';
import {
  addWidgetItem,
  applyGeometryChange,
  buildSavePayload,
  removeItem,
} from './dashboard.orchestration';

// ── Fixtures ────────────────────────────────────────────────────────────────────

const span = {
  minCols: 3,
  maxCols: 6,
  minRows: 2,
  maxRows: 4,
  defaultCols: 3,
  defaultRows: 2,
};

function makeWidget(id: string, permission?: string): AuroraWidgetDef {
  return {
    id,
    translation: `widget.${id}.Title`,
    iconUrl: 'https://example.test/icon.svg',
    permission,
    component: () => Promise.resolve(class StubWidget {}),
    span,
  };
}

function makeLayoutItem(
  id: string,
  widgetId: string,
  x = 0,
  y = 0,
  cols = 3,
  rows = 2,
): DashboardLayoutItem {
  return { id, layoutId: 'layout-1', widgetId, x, y, cols, rows };
}

function makeGridItem(id: string, x = 0, y = 0, cols = 3, rows = 2): DashboardGridItem {
  return { id, x, y, cols, rows, span };
}

// ── Orchestration helpers (pure) ─────────────────────────────────────────────────

describe('applyGeometryChange — drag/resize updates the matching item only', () => {
  it('replaces x/y/cols/rows of the matching item, leaving others untouched', () => {
    const items = [makeGridItem('a', 0, 0, 3, 2), makeGridItem('b', 3, 0, 3, 2)];

    const result = applyGeometryChange(items, { id: 'b', x: 6, y: 2, cols: 4, rows: 3 });

    expect(result.find((i) => i.id === 'a')).toEqual(items[0]);
    expect(result.find((i) => i.id === 'b')).toEqual(
      expect.objectContaining({ id: 'b', x: 6, y: 2, cols: 4, rows: 3 }),
    );
  });

  it('returns a new array (immutability) and keeps span intact', () => {
    const items = [makeGridItem('a')];
    const result = applyGeometryChange(items, { id: 'a', x: 1, y: 1, cols: 3, rows: 2 });

    expect(result).not.toBe(items);
    expect(result[0].span).toEqual(span);
  });
});

describe('addWidgetItem — catalog add flow', () => {
  it('appends a new item with the widget DEFAULT span at a non-overlapping position', () => {
    const widget = makeWidget('iam.kpi');
    const items = [makeGridItem('a', 0, 0, 3, 2)]; // occupies cols 0-2

    const result = addWidgetItem(items, widget, 'temp-1');

    expect(result).toHaveLength(2);
    const added = result.find((i) => i.id === 'temp-1')!;
    expect(added.cols).toBe(span.defaultCols);
    expect(added.rows).toBe(span.defaultRows);
    // findNextPosition places it beside the existing item (cols 3-5), not overlapping.
    expect(added.x).toBe(3);
    expect(added.y).toBe(0);
  });

  it('places the first widget at the origin', () => {
    const result = addWidgetItem([], makeWidget('iam.kpi'), 'temp-1');
    expect(result[0]).toEqual(expect.objectContaining({ x: 0, y: 0 }));
  });
});

describe('removeItem — delete flow', () => {
  it('drops the item by id and returns a new array', () => {
    const items = [makeGridItem('a'), makeGridItem('b')];
    const result = removeItem(items, 'a');

    expect(result.map((i) => i.id)).toEqual(['b']);
    expect(result).not.toBe(items);
  });
});

describe('buildSavePayload — persisted layout matches the grid', () => {
  it('maps each grid item to its backing widgetId with current geometry', () => {
    const items = [makeGridItem('item-1', 2, 3, 4, 2)];
    const widgetIdById = new Map([['item-1', 'iam.kpi']]);

    const payload = buildSavePayload(items, widgetIdById);

    expect(payload.items).toEqual([{ widgetId: 'iam.kpi', x: 2, y: 3, cols: 4, rows: 2 }]);
  });

  it('drops items whose widgetId cannot be resolved', () => {
    const items = [makeGridItem('item-1'), makeGridItem('ghost')];
    const widgetIdById = new Map([['item-1', 'iam.kpi']]);

    const payload = buildSavePayload(items, widgetIdById);

    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].widgetId).toBe('iam.kpi');
  });
});

// ── Component flow (LayoutService mocked; no template render → no gridster mount) ──
//
// We exercise the component through its PUBLIC methods (ngOnInit / onWidgetSelected /
// saveLayout) WITHOUT calling fixture.detectChanges(). Rendering the template would mount
// angular-gridster2 → NG0103 in JSDOM; the load → resolve → add → save → re-fetch flow lives
// entirely in TypeScript, so we drive it directly. Same harness style as hub-launchpad.spec.

class FakeCurrentAccount implements CurrentAccountService {
  readonly permissions: Signal<readonly string[]> = signal<readonly string[]>(['iam.account.get']);
  readonly permissionsLoaded: Signal<boolean> = signal(true);
  readonly displayName: Signal<string> = signal('');
  readonly email: Signal<string> = signal('');
  // Neutral values (F6): this fake never exercises role UI preferences — widening it to the full
  // port surface turns the NEXT port widening into a compile error here instead of a runtime
  // TypeError against a fake missing members.
  readonly defaultRedirection: Signal<string | null> = signal(null);
  readonly hasHiddenVerticalNavigation: Signal<boolean> = signal(false);
  readonly loaded: Signal<boolean> = signal(true);
  hasPermission(): boolean {
    return true;
  }
  load(): void {}
}

function setupComponent(options: { widgets: AuroraWidgetDef[]; layout: DashboardLayout | null }) {
  const fetchMyLayout = vi.fn().mockReturnValue(of(options.layout));
  const saveMyLayout = vi.fn().mockReturnValue(of(true));
  const layoutService = { fetchMyLayout, saveMyLayout };

  TestBed.configureTestingModule({
    imports: [
      DashboardComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      { provide: LayoutService, useValue: layoutService },
      { provide: CurrentAccountService, useClass: FakeCurrentAccount },
      ...options.widgets.map((w) => ({ provide: AURORA_WIDGET, useValue: w, multi: true })),
    ],
  });

  const fixture = TestBed.createComponent(DashboardComponent);
  const component = fixture.componentInstance;
  // Drive the lifecycle manually WITHOUT detectChanges() so the template (and gridster) never
  // render. ngOnInit only calls loadLayout(), which uses already-injected services.
  component.ngOnInit();
  return { component, fetchMyLayout, saveMyLayout };
}

describe('DashboardComponent — 6.1 renders persisted items at their geometry', () => {
  it('loads the layout and exposes one grid item per persisted item, preserving geometry', () => {
    const { component, fetchMyLayout } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'iam.kpi', 2, 3, 4, 2)] },
    });

    expect(fetchMyLayout).toHaveBeenCalledTimes(1);
    expect(component.items()).toHaveLength(1);
    expect(component.items()[0]).toEqual(
      expect.objectContaining({ id: 'item-1', x: 2, y: 3, cols: 4, rows: 2 }),
    );
  });
});

describe('DashboardComponent — 6.1 skips items whose widgetId does not resolve', () => {
  it('drops a persisted item whose widgetId matches no visible widget', () => {
    const { component } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: {
        id: 'l1',
        items: [makeLayoutItem('item-1', 'iam.kpi'), makeLayoutItem('item-2', 'iam.ghost')],
      },
    });

    expect(component.items().map((i) => i.id)).toEqual(['item-1']);
  });

  it('renders an empty grid when the account has no layout yet', () => {
    const { component } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: null,
    });

    expect(component.items()).toHaveLength(0);
  });
});

describe('DashboardComponent — 6.1 adding a widget creates an item with the default span', () => {
  it('appends the chosen widget at its default span when a catalog item is selected', () => {
    const { component } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: null,
    });

    component.onWidgetSelected({
      id: '',
      layoutId: '',
      widgetId: 'iam.kpi',
      x: 0,
      y: 0,
      cols: span.defaultCols,
      rows: span.defaultRows,
    });

    expect(component.items()).toHaveLength(1);
    expect(component.items()[0].cols).toBe(span.defaultCols);
    expect(component.items()[0].rows).toBe(span.defaultRows);
  });

  it('ignores a selection whose widgetId is not in the registry (no item added)', () => {
    const { component } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: null,
    });

    component.onWidgetSelected({
      id: '',
      layoutId: '',
      widgetId: 'iam.ghost',
      x: 0,
      y: 0,
      cols: 3,
      rows: 2,
    });

    expect(component.items()).toHaveLength(0);
  });
});

describe('DashboardComponent — 6.1 after save, keeps the layout without re-fetching', () => {
  it('saves the placed widget then leaves edit mode WITHOUT re-fetching (no tile teardown)', () => {
    const { component, fetchMyLayout, saveMyLayout } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'iam.kpi', 1, 1, 3, 2)] },
    });
    expect(fetchMyLayout).toHaveBeenCalledTimes(1);
    component.startEditing();

    component.saveLayout();

    expect(saveMyLayout).toHaveBeenCalledTimes(1);
    const payload = saveMyLayout.mock.calls[0][0];
    expect(payload.items).toEqual([{ widgetId: 'iam.kpi', x: 1, y: 1, cols: 3, rows: 2 }]);

    // No re-fetch on success: saving is a wholesale replace and the server never echoes item ids
    // back, so re-fetching would only swap each tile's `track` id for a fresh PK and tear down /
    // rebuild every widget. The layout stays on screen untouched; we just leave edit mode.
    expect(fetchMyLayout).toHaveBeenCalledTimes(1);
    expect(component.editMode()).toBe(false);
    expect(component.items()).toHaveLength(1);
  });

  it('includes a widget ADDED this session (temp id) in the save payload', () => {
    // Bug C regression: a widget placed from the catalog is mapped via a temporary client id.
    // If that temp id → widgetId mapping is dropped, buildSavePayload emits an empty `items`
    // and the backend persists nothing (the dashboard reloads empty). This locks the mapping.
    const { component, saveMyLayout } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: null, // start empty, then add a widget from the catalog
    });

    component.onWidgetSelected({
      id: '',
      layoutId: '',
      widgetId: 'iam.kpi',
      x: 0,
      y: 0,
      cols: span.defaultCols,
      rows: span.defaultRows,
    });

    component.saveLayout();

    expect(saveMyLayout).toHaveBeenCalledTimes(1);
    const payload = saveMyLayout.mock.calls[0][0];
    expect(payload.items).toHaveLength(1);
    expect(payload.items[0]).toEqual(
      expect.objectContaining({
        widgetId: 'iam.kpi',
        cols: span.defaultCols,
        rows: span.defaultRows,
      }),
    );
  });

  it('does NOT re-fetch when the save fails', () => {
    const { component, fetchMyLayout, saveMyLayout } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'iam.kpi')] },
    });
    saveMyLayout.mockReturnValue(throwError(() => new Error('boom')));

    component.saveLayout();

    expect(fetchMyLayout).toHaveBeenCalledTimes(1); // only the initial load
  });
});
