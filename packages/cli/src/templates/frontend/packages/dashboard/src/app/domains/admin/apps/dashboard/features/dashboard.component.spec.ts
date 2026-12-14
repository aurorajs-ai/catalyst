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
import { Component, input, signal, type Signal } from '@angular/core';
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
  config?: unknown,
): DashboardLayoutItem {
  return { id, layoutId: 'layout-1', widgetId, x, y, cols, rows, config };
}

/** A widget declaring a config contract (design D3) — used by the `inputsFor` merge tests. */
function makeConfigurableWidget(id: string, inputs?: Record<string, unknown>): AuroraWidgetDef {
  return {
    id,
    translation: `widget.${id}.Title`,
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(class StubWidget {}),
    span,
    inputs,
    config: {
      version: 1,
      validateConfig: () => ({ valid: true }),
      editor: () => Promise.resolve(class StubEditor {}),
    },
  };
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
    const configById = new Map<string, unknown>();

    const payload = buildSavePayload(items, widgetIdById, configById);

    expect(payload.items).toEqual([
      { widgetId: 'iam.kpi', x: 2, y: 3, cols: 4, rows: 2, config: null },
    ]);
  });

  it('drops items whose widgetId cannot be resolved', () => {
    const items = [makeGridItem('item-1'), makeGridItem('ghost')];
    const widgetIdById = new Map([['item-1', 'iam.kpi']]);
    const configById = new Map<string, unknown>();

    const payload = buildSavePayload(items, widgetIdById, configById);

    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].widgetId).toBe('iam.kpi');
  });

  // Task 2.3 (RED → 2.4 GREEN): each item's config comes from a PARALLEL configByItemId map,
  // resolved by grid-item id — never from the widget definition, never shared across instances.
  it('sends each item’s config from the configByItemId map', () => {
    const items = [makeGridItem('item-1', 0, 0, 3, 2)];
    const widgetIdById = new Map([['item-1', 'reporting.report-value']]);
    const configById = new Map<string, unknown>([['item-1', { version: 1, reportId: 'R1' }]]);

    const payload = buildSavePayload(items, widgetIdById, configById);

    expect(payload.items).toEqual([
      {
        widgetId: 'reporting.report-value',
        x: 0,
        y: 0,
        cols: 3,
        rows: 2,
        config: { version: 1, reportId: 'R1' },
      },
    ]);
  });

  it('sends null config for an item absent from the configByItemId map', () => {
    const items = [makeGridItem('item-1'), makeGridItem('item-2')];
    const widgetIdById = new Map([
      ['item-1', 'iam.kpi'],
      ['item-2', 'reporting.report-value'],
    ]);
    // Only item-2 has a configuration; item-1 (a plain widget) has none.
    const configById = new Map<string, unknown>([['item-2', { version: 1, reportId: 'R1' }]]);

    const payload = buildSavePayload(items, widgetIdById, configById);

    const item1 = payload.items.find((i) => i.widgetId === 'iam.kpi');
    const item2 = payload.items.find((i) => i.widgetId === 'reporting.report-value');
    expect(item1?.config).toBeNull();
    expect(item2?.config).toEqual({ version: 1, reportId: 'R1' });
  });

  it('never leaks one instance’s config onto another instance of the same widget', () => {
    const items = [makeGridItem('item-1'), makeGridItem('item-2')];
    const widgetIdById = new Map([
      ['item-1', 'reporting.report-value'],
      ['item-2', 'reporting.report-value'],
    ]);
    const configById = new Map<string, unknown>([
      ['item-1', { version: 1, reportId: 'R1' }],
      ['item-2', { version: 1, reportId: 'R2' }],
    ]);

    const payload = buildSavePayload(items, widgetIdById, configById);

    const item1 = payload.items.find((i) => i === payload.items[0]);
    expect(payload.items[0].config).toEqual({ version: 1, reportId: 'R1' });
    expect(payload.items[1].config).toEqual({ version: 1, reportId: 'R2' });
    expect(item1?.config).not.toEqual(payload.items[1].config);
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
  readonly accountId: Signal<string | null> = signal(null);
  readonly tenants: Signal<readonly { id: string; name: string }[]> = signal([]);
  readonly avatarSrc: Signal<string | null> = signal(null);
  readonly initials: Signal<string> = signal('');
  hasPermission(): boolean {
    return true;
  }
  metaList(): Signal<readonly unknown[]> {
    return signal<readonly unknown[]>([]);
  }
  addMetaItems(): void {}
  removeMetaItems(): void {}
  openProfile(): void {}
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

/**
 * Same setup as `setupComponent`, but WITHOUT driving `ngOnInit()` manually — the caller renders
 * with `fixture.detectChanges()` instead, so the REAL template (grid, tile, outlet) mounts. Only
 * the reconfigure-remount spec below needs a real render; every other spec in this file avoids it
 * (GridStack needs a `ResizeObserver` stub — see that spec's `beforeAll`).
 */
function setupRenderedComponent(options: {
  widgets: AuroraWidgetDef[];
  layout: DashboardLayout | null;
}) {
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
  return { component: fixture.componentInstance, fixture, fetchMyLayout, saveMyLayout };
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

// Item 4a (SPEC CONFORMITY): the catalog's confirmed configuration must flow through the
// FULL page-side add path — onWidgetSelected -> configByItemId -> inputsFor's merge (D5) AND
// the save payload (buildSavePayload) — not just through the pure orchestration helpers
// tested in isolation above.
describe('DashboardComponent — onWidgetSelected carries the confirmed config into configByItemId and the save payload (4a)', () => {
  it('stores the config from a configurable-widget catalog selection and includes it when saving', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component, saveMyLayout } = setupComponent({
      widgets: [widget],
      layout: null,
    });

    component.onWidgetSelected({
      id: '',
      layoutId: '',
      widgetId: 'reporting.report-value',
      x: 0,
      y: 0,
      cols: span.defaultCols,
      rows: span.defaultRows,
      config: { version: 1, reportId: 'R9' },
    });

    const itemId = component.items()[0].id;
    // Reaches the mounted widget's inputs (D5 merge) — proves configByItemId was updated.
    expect(component.inputsFor(itemId)?.['config']).toEqual({ version: 1, reportId: 'R9' });

    component.saveLayout();
    const payload = saveMyLayout.mock.calls[0][0];
    expect(payload.items[0].config).toEqual({ version: 1, reportId: 'R9' });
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
    expect(payload.items).toEqual([
      { widgetId: 'iam.kpi', x: 1, y: 1, cols: 3, rows: 2, config: null },
    ]);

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

// ── inputsFor — per-instance config merge (design D5, task 2.5) ────────────────────
//
// `inputsFor` MUST return EXACTLY `def.inputs` for a widget without a config contract
// (unchanged behavior) and `{ ...def.inputs, config, reconfigure }` for one WITH a contract.
// Each test fails if the merge is skipped, if `config` leaks another instance's value, or if
// `reconfigure` is missing/not callable.

describe('DashboardComponent — inputsFor: widget WITHOUT a config contract is unaffected', () => {
  it('returns exactly def.inputs, with no config/reconfigure keys added', () => {
    const widget = makeWidget('iam.kpi', 'iam.account.get');
    (widget as { inputs?: Record<string, unknown> }).inputs = { columns: ['a', 'b'] };
    const { component } = setupComponent({
      widgets: [widget],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'iam.kpi')] },
    });

    const inputs = component.inputsFor('item-1');

    expect(inputs).toEqual({ columns: ['a', 'b'] });
    // If the merge always ran, these keys would leak in even for a plain widget → FAILS.
    expect(inputs).not.toHaveProperty('config');
    expect(inputs).not.toHaveProperty('reconfigure');
  });
});

describe('DashboardComponent — inputsFor: widget WITH a config contract merges config + reconfigure', () => {
  it('returns def.inputs plus the instance config and a callable reconfigure', () => {
    const widget = makeConfigurableWidget('reporting.report-value', { foo: 'bar' });
    const { component } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
        ],
      },
    });

    const inputs = component.inputsFor('item-1');

    // def.inputs must still be present (merge, not replace).
    expect(inputs?.['foo']).toBe('bar');
    expect(inputs?.['config']).toEqual({ version: 1, reportId: 'R1' });
    expect(typeof inputs?.['reconfigure']).toBe('function');
  });

  it('gives each instance of the SAME widget only its own config — never the other one’s', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
          makeLayoutItem('item-2', 'reporting.report-value', 3, 0, 3, 2, {
            version: 1,
            reportId: 'R2',
          }),
        ],
      },
    });

    const inputs1 = component.inputsFor('item-1');
    const inputs2 = component.inputsFor('item-2');

    // If config were read from the widget definition instead of the per-item map, both
    // instances would show the SAME value (or both undefined) → this catches that regression.
    expect(inputs1?.['config']).toEqual({ version: 1, reportId: 'R1' });
    expect(inputs2?.['config']).toEqual({ version: 1, reportId: 'R2' });
    expect(inputs1?.['config']).not.toEqual(inputs2?.['config']);
  });

  it('passes null config for a configurable widget instance with no stored configuration', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'reporting.report-value')] },
    });

    const inputs = component.inputsFor('item-1');

    expect(inputs?.['config']).toBeNull();
  });
});

// ── Reconfigure flow wiring (design D4, tasks 2.6/2.8) ──────────────────────────
//
// The dialog itself is tested in `widget-catalog-dialog.component.spec.ts`; here we test the
// PAGE's side of the protocol: which widgets offer the action, what `openReconfigure` prepares,
// what `onReconfigured` changes (and does NOT change), and the `canEditByWidth` gate on the
// `reconfigure` callback the widget receives via `inputsFor`.

describe('DashboardComponent — hasContract: only widgets WITH a config contract offer Reconfigure', () => {
  it('is true for a configurable widget instance and false for a plain one', () => {
    const { component } = setupComponent({
      widgets: [
        makeWidget('iam.kpi', 'iam.account.get'),
        makeConfigurableWidget('reporting.report-value'),
      ],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'iam.kpi'),
          makeLayoutItem('item-2', 'reporting.report-value'),
        ],
      },
    });

    expect(component.hasContract('item-1')).toBe(false);
    expect(component.hasContract('item-2')).toBe(true);
  });
});

describe('DashboardComponent — openReconfigure: prepares the reconfigure target', () => {
  it('sets reconfigureTarget with the item’s widget and CURRENT stored config, and opens the dialog', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
        ],
      },
    });

    component.openReconfigure('item-1');

    expect(component.catalogOpen()).toBe(true);
    expect(component.reconfigureTarget()).toEqual({
      itemId: 'item-1',
      widget,
      config: { version: 1, reportId: 'R1' },
    });
  });

  it('is a no-op for a widget with no config contract', () => {
    const { component } = setupComponent({
      widgets: [makeWidget('iam.kpi', 'iam.account.get')],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'iam.kpi')] },
    });

    component.openReconfigure('item-1');

    expect(component.catalogOpen()).toBe(false);
    expect(component.reconfigureTarget()).toBeNull();
  });

  it('openCatalog (Add flow) clears any stale reconfigureTarget', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, { version: 1 })],
      },
    });
    component.openReconfigure('item-1');
    expect(component.reconfigureTarget()).not.toBeNull();

    component.openCatalog();

    expect(component.reconfigureTarget()).toBeNull();
    expect(component.catalogOpen()).toBe(true);
  });
});

describe('DashboardComponent — onReconfigured: replaces ONLY that instance’s config', () => {
  it('updates the config map, keeps geometry, and closes the dialog', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component, saveMyLayout } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 2, 3, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
        ],
      },
    });
    component.openReconfigure('item-1');

    component.onReconfigured({ itemId: 'item-1', config: { version: 1, reportId: 'R2' } });

    expect(component.catalogOpen()).toBe(false);
    expect(component.reconfigureTarget()).toBeNull();
    // Geometry is untouched by a reconfigure — only the config map entry changed.
    expect(component.items()[0]).toEqual(
      expect.objectContaining({ id: 'item-1', x: 2, y: 3, cols: 3, rows: 2 }),
    );

    component.saveLayout();
    const payload = saveMyLayout.mock.calls[0][0];
    expect(payload.items[0].config).toEqual({ version: 1, reportId: 'R2' });
  });

  it('never touches a DIFFERENT instance’s config', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component, saveMyLayout } = setupComponent({
      widgets: [widget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
          makeLayoutItem('item-2', 'reporting.report-value', 3, 0, 3, 2, {
            version: 1,
            reportId: 'R2',
          }),
        ],
      },
    });

    component.onReconfigured({ itemId: 'item-1', config: { version: 1, reportId: 'R1-NEW' } });
    component.saveLayout();

    const payload = saveMyLayout.mock.calls[0][0];
    const item1 = payload.items.find((i: { widgetId: string }, idx: number) => idx === 0);
    const item2 = payload.items[1];
    expect(item1.config).toEqual({ version: 1, reportId: 'R1-NEW' });
    expect(item2.config).toEqual({ version: 1, reportId: 'R2' });
  });
});

describe('DashboardComponent — reconfigure callback (inputsFor): gated by canEditByWidth', () => {
  it('enters edit mode and opens the dialog when the grid is wide enough to edit', () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'reporting.report-value')] },
    });
    // canEditByWidth defaults to true.

    const reconfigure = component.inputsFor('item-1')?.['reconfigure'] as () => void;
    reconfigure();

    expect(component.editMode()).toBe(true);
    expect(component.catalogOpen()).toBe(true);
  });

  it('offers no reconfigure input at all below desktop width (canEditByWidth false)', () => {
    // Fixed at the source (SPEC CONFORMITY): below desktop width `inputsFor` must omit
    // `reconfigure` entirely, not hand the widget a callback that silently no-ops on click —
    // a widget only renders its "Reconfigure" button when the input is defined, so a present
    // but inert callback would render a dead button the user could still click.
    const widget = makeConfigurableWidget('reporting.report-value');
    const { component } = setupComponent({
      widgets: [widget],
      layout: { id: 'l1', items: [makeLayoutItem('item-1', 'reporting.report-value')] },
    });
    component.onEditableByWidthChange(false);

    const inputs = component.inputsFor('item-1');

    // `undefined`, not omitted — the object still carries the key (spread + a ternary that
    // resolves to `undefined`), which is exactly what an Angular input needs to render as
    // "absent" (`input<T | undefined>(undefined)` treats both the same way).
    expect(inputs?.['reconfigure']).toBeUndefined();
  });
});

// ── Reconfigure remounts the widget (design D4, SPEC CONFORMITY fix) ────────────────
//
// `NgComponentOutlet` only calls `setInput` when `ngComponentOutletInputs` changes — it never
// destroys/recreates the projected component. Before this fix, a confirmed reconfigure only
// updated `configByItemId`, so the mounted widget kept its ORIGINAL `ngOnInit`/`refresh` state
// and silently ignored the new config. These specs render the REAL template (the grid, the
// tile, and the outlet) with GridStack's `ResizeObserver` dependency stubbed — JSDOM has no
// `ResizeObserver` — and assert the projected component is torn down and a NEW instance is
// created, receiving the new config, while a DIFFERENT tile's instance is left alone.

/** Minimal `ResizeObserver` stub — GridStack's standard-grid init calls `observe`/`disconnect`
 * on it; JSDOM provides neither. */
class StubResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

let configurableConstructions = 0;
const configurableInstances: ProbeConfigurableWidgetComponent[] = [];

/** Stands in for a real report widget: declares `config`/`reconfigure` like any widget with a
 * config contract (design D3), and counts its own constructions so a test can prove a NEW
 * instance was created (remounted) rather than the SAME instance receiving a new input value. */
@Component({
  selector: 'probe-configurable-widget',
  template: `
    configurable
  `,
})
class ProbeConfigurableWidgetComponent {
  readonly config = input<unknown>(null);
  readonly reconfigure = input<(() => void) | undefined>(undefined);
  constructor() {
    configurableConstructions++;
    configurableInstances.push(this);
  }
}

let otherConstructions = 0;

/** A second, UNRELATED tile's widget (no config contract) — used to prove that reconfiguring
 * one instance does not remount every other tile on the dashboard. */
@Component({
  selector: 'probe-other-widget',
  template: `
    other
  `,
})
class ProbeOtherWidgetComponent {
  constructor() {
    otherConstructions++;
  }
}

function makeProbeConfigurableWidget(): AuroraWidgetDef {
  return {
    id: 'reporting.report-value',
    translation: 'widget.reporting.report-value.Title',
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(ProbeConfigurableWidgetComponent),
    span,
    config: {
      version: 1,
      validateConfig: () => ({ valid: true }),
      editor: () => Promise.resolve(ProbeConfigurableWidgetComponent),
    },
  };
}

function makeProbeOtherWidget(): AuroraWidgetDef {
  return {
    id: 'iam.kpi',
    translation: 'widget.iam.kpi.Title',
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(ProbeOtherWidgetComponent),
    span,
  };
}

describe('DashboardComponent — onReconfigured remounts ONLY the reconfigured tile', () => {
  const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;

  beforeAll(() => {
    (globalThis as { ResizeObserver: unknown }).ResizeObserver = StubResizeObserver;
  });

  afterAll(() => {
    (globalThis as { ResizeObserver: unknown }).ResizeObserver = originalResizeObserver;
  });

  beforeEach(() => {
    configurableConstructions = 0;
    configurableInstances.length = 0;
    otherConstructions = 0;
  });

  it('destroys and recreates the reconfigured widget with its new config, leaving the other tile untouched', async () => {
    const configurableWidget = makeProbeConfigurableWidget();
    const otherWidget = makeProbeOtherWidget();
    const { component, fixture } = setupRenderedComponent({
      widgets: [configurableWidget, otherWidget],
      layout: {
        id: 'l1',
        items: [
          makeLayoutItem('item-1', 'reporting.report-value', 0, 0, 3, 2, {
            version: 1,
            reportId: 'R1',
          }),
          makeLayoutItem('item-2', 'iam.kpi', 3, 0, 3, 2),
        ],
      },
    });

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Both tiles mounted exactly once, before any reconfigure.
    expect(configurableConstructions).toBe(1);
    expect(otherConstructions).toBe(1);
    expect(configurableInstances[0].config()).toEqual({ version: 1, reportId: 'R1' });

    component.onReconfigured({ itemId: 'item-1', config: { version: 1, reportId: 'R2' } });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // The reconfigured tile's widget was torn down and a NEW instance created…
    expect(configurableConstructions).toBe(2);
    expect(configurableInstances[1]).not.toBe(configurableInstances[0]);
    // …receiving the NEW configuration, not the stale one.
    expect(configurableInstances[1].config()).toEqual({ version: 1, reportId: 'R2' });
    // The unrelated tile was NOT remounted.
    expect(otherConstructions).toBe(1);
  });
});
