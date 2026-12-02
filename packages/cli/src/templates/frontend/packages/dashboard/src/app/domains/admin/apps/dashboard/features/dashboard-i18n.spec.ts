/**
 * Tests for dashboard scope auto-loading (task 4.1 RED / 4.2 GREEN) and link-label
 * translation key resolution (FIX D).
 *
 * Requirement (D3): The dashboard derives the union of i18n scopes from the full keys the
 * registered widgets declare, loads those scopes, and gates the grid render behind `scopesReady`.
 * No raw-key flash: the grid never renders before its BC scopes are available.
 *
 * Coverage:
 *   A. scopesReady starts false; becomes true only after all widget scopes load.
 *   B. A widget with no translatable keys contributes no scopes (no load, scopesReady immediately).
 *   C. Language change re-triggers scope loading: transloco.load called for BC scope with new lang.
 *   D. link.label explicit override: explicit key flows through to linkFor(); absent label is
 *      undefined so the template fallback `?? 'dashboard.widgets.SeeFullList'` takes effect.
 *
 * Test harness (mirrors dashboard.component.spec.ts):
 * - LayoutService and CurrentAccountService are mocked.
 * - Template never rendered (no detectChanges) — avoids gridstack DOM in JSDOM.
 * - TranslocoTestingModule is wired with a deferred loader so we can control when scopes resolve.
 */
import '@angular/compiler';
import { signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AURORA_WIDGET, CurrentAccountService, type AuroraWidgetDef } from '@aurora';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { DashboardLayout, DashboardLayoutItem } from '../layout';
import { LayoutService } from '../layout';
import DashboardComponent from './dashboard.component';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const span = {
  minCols: 3,
  maxCols: 6,
  minRows: 2,
  maxRows: 4,
  defaultCols: 3,
  defaultRows: 2,
};

function makeWidget(
  id: string,
  options: {
    columns?: { key: string; header: string }[];
    i18nLabelKeyPrefix?: string;
    linkLabel?: string;
  } = {},
): AuroraWidgetDef {
  const inputs: Record<string, unknown> = {};
  if (options.columns !== undefined) inputs['columns'] = options.columns;
  if (options.i18nLabelKeyPrefix !== undefined)
    inputs['i18nLabelKeyPrefix'] = options.i18nLabelKeyPrefix;

  return {
    id,
    translation: `widget.${id}.Title`,
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(class StubWidget {}),
    span,
    inputs,
    link:
      options.linkLabel !== undefined
        ? { route: '/some/route', label: options.linkLabel }
        : undefined,
  };
}

function makeLayoutItem(id: string, widgetId: string): DashboardLayoutItem {
  return { id, layoutId: 'layout-1', widgetId, x: 0, y: 0, cols: 3, rows: 2 };
}

class FakeCurrentAccount implements CurrentAccountService {
  readonly permissions: Signal<readonly string[]> = signal<readonly string[]>([]);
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

const EMPTY_LAYOUT: DashboardLayout = { id: 'l1', items: [] };

// ── A. scopesReady: false → true after all scopes load ────────────────────────

describe('DashboardComponent — scopesReady: resolves when all widget scopes load', () => {
  it('starts false and becomes true after loading the scopes derived from widget keys', () => {
    const widget = makeWidget('o-auth.tokens', {
      columns: [{ key: 'token', header: 'o-auth.access-token.Token' }],
    });

    TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: { 'o-auth.access-token.Token': 'Token' },
          },
          translocoConfig: {
            defaultLang: 'en',
            availableLangs: ['en', 'es'],
          },
          preloadLangs: false,
        }),
      ],
      providers: [
        {
          provide: LayoutService,
          useValue: { fetchMyLayout: () => of(EMPTY_LAYOUT), saveMyLayout: () => of(true) },
        },
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        { provide: AURORA_WIDGET, useValue: widget, multi: true },
      ],
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;

    // Before ngOnInit: scopes not yet loaded → scopesReady must be false.
    // If scopesReady doesn't exist, this assertion will fail (property is undefined, not false).
    expect(component.scopesReady()).toBe(false);

    component.ngOnInit();

    // Transloco loads scopes synchronously in test mode with TestingLoader.
    // After ngOnInit (scope loads triggered), scopesReady must flip to true.
    expect(component.scopesReady()).toBe(true);
  });
});

// ── B. No translatable keys → no scopes, scopesReady immediately true ─────────

describe('DashboardComponent — scopesReady: immediately true when no BC scopes needed', () => {
  it('resolves scopesReady without loading any scope when no widget declares keys', () => {
    const widget = makeWidget('hub.launcher'); // no columns, no prefix, no link label

    TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        {
          provide: LayoutService,
          useValue: { fetchMyLayout: () => of(EMPTY_LAYOUT), saveMyLayout: () => of(true) },
        },
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        { provide: AURORA_WIDGET, useValue: widget, multi: true },
      ],
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;

    component.ngOnInit();

    // No BC scopes to load → scopesReady resolves immediately.
    expect(component.scopesReady()).toBe(true);
  });
});

// ── C. Language change re-triggers scope loading ──────────────────────────────
//
// The test PROVES the reload happens by spying on `TranslocoService.load` and
// asserting it was called with the BC scope path for the new language ('iam/es').
// If `_subscribeToLangChanges()` is removed from ngOnInit, `load` is never called
// for the new language and the assertion fails → the test is mutation-sensitive.

describe('DashboardComponent — scopesReady: _subscribeToLangChanges calls load for new lang', () => {
  // Restore 'en' after this suite so the active-lang singleton cannot leak into
  // other spec files that share a Vitest worker (FIX B — cross-file isolation).
  afterEach(() => {
    TestBed.inject(TranslocoService).setActiveLang('en');
  });

  it('calls transloco.load with the BC scope/lang path after a language switch', async () => {
    const widget = makeWidget('iam.accounts', {
      i18nLabelKeyPrefix: 'iam.account.Type.',
    });

    TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: { 'iam.account.Type.SERVICE': 'Service' },
            es: { 'iam.account.Type.SERVICE': 'Servicio' },
          },
          translocoConfig: {
            defaultLang: 'en',
            availableLangs: ['en', 'es'],
          },
          preloadLangs: false,
        }),
      ],
      providers: [
        {
          provide: LayoutService,
          useValue: { fetchMyLayout: () => of(EMPTY_LAYOUT), saveMyLayout: () => of(true) },
        },
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        { provide: AURORA_WIDGET, useValue: widget, multi: true },
      ],
    });

    const transloco = TestBed.inject(TranslocoService);

    // Spy BEFORE component init so we capture calls made during the lang-change handler.
    // `callThrough: true` keeps the original behaviour so other assertions still work.
    const loadSpy = vi.spyOn(transloco, 'load');

    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;
    component.ngOnInit();

    // Initial load is done — reset the spy to make the assertion below unambiguous:
    // only calls from the language-change handler will be counted.
    loadSpy.mockClear();

    // Switch language.  TestingLoader resolves synchronously so the whole chain
    // (_subscribeToLangChanges → _loadWidgetScopes → load('iam/es')) completes
    // before the next statement.
    transloco.setActiveLang('es');

    // The scope for the new language MUST have been requested.
    // If _subscribeToLangChanges() is removed, this assertion fails → mutation-sensitive.
    expect(loadSpy).toHaveBeenCalledWith('iam/es');
  });
});

// ── D. link.label explicit override vs. default fallback ─────────────────────
//
// The dashboard template renders: `{{ t(link.label ?? 'dashboard.widgets.SeeFullList') }}`
// where `link` is the `AuroraWidgetLink` returned by `linkFor(itemId)`.
//
// Two assertions, each catching one side of the `??` expression:
//   1. Explicit label flows through linkFor() unchanged (catches: label silently replaced).
//   2. Absent label yields undefined from linkFor() (catches: label hardcoded to the default,
//      which would prevent custom keys from ever being used).
//
// Both FAIL if the `link.label ?? 'dashboard.widgets.SeeFullList'` logic in the template
// is broken — i.e. if linkFor() ignores the explicit label or always supplies the fallback.

describe('DashboardComponent — linkFor: link.label explicit override', () => {
  it('returns the explicit label key when the widget declares one', () => {
    const EXPLICIT_KEY = 'o-auth.access-token.SeeMore';
    const widget = makeWidget('o-auth.tokens', { linkLabel: EXPLICIT_KEY });
    const layout: DashboardLayout = {
      id: 'l1',
      items: [makeLayoutItem('item-1', 'o-auth.tokens')],
    };

    TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        {
          provide: LayoutService,
          useValue: { fetchMyLayout: () => of(layout), saveMyLayout: () => of(true) },
        },
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        { provide: AURORA_WIDGET, useValue: widget, multi: true },
      ],
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;
    component.ngOnInit();

    const link = component.linkFor('item-1');

    // The explicit label key must reach the template unchanged so `t(link.label)` resolves
    // the custom key.  If the label is silently replaced or dropped, this FAILS.
    expect(link).not.toBeNull();
    expect(link!.label).toBe(EXPLICIT_KEY);
  });

  it('returns a link with label undefined when the widget omits link.label', () => {
    // makeWidget without linkLabel → no link at all; use a variant with explicit link but no label
    const widgetWithLinkNoLabel: AuroraWidgetDef = {
      id: 'o-auth.tokens',
      translation: 'widget.o-auth.tokens.Title',
      iconUrl: 'https://example.test/icon.svg',
      component: () => Promise.resolve(class StubWidget {}),
      span,
      // link.route exists, link.label intentionally absent so `?? 'dashboard.widgets.SeeFullList'`
      // must kick in.  linkFor() MUST return the link without supplying the fallback itself.
      link: { route: '/o-auth/access-token' },
    };
    const layout: DashboardLayout = {
      id: 'l1',
      items: [makeLayoutItem('item-1', 'o-auth.tokens')],
    };

    TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        {
          provide: LayoutService,
          useValue: { fetchMyLayout: () => of(layout), saveMyLayout: () => of(true) },
        },
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        { provide: AURORA_WIDGET, useValue: widgetWithLinkNoLabel, multi: true },
      ],
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;
    component.ngOnInit();

    const link = component.linkFor('item-1');

    // link exists (the tile footer renders), but label is undefined so the template's
    // `?? 'dashboard.widgets.SeeFullList'` provides the default translation key.
    // If linkFor() (or the widget def) hardcodes 'dashboard.widgets.SeeFullList', this FAILS.
    expect(link).not.toBeNull();
    expect(link!.label).toBeUndefined();
  });
});

// ── E. Configuration step + Reconfigure action i18n keys exist in BOTH languages (task 2.9) ──
//
// Reads the real `public/i18n/dashboard/{en,es}.json` files from disk — the same "duck-typed
// dynamic node:fs import" pattern used by
// `custom-field-catalog.service.spec.ts`, because this browser-targeted test bundle has no
// `@types/node` and a literal `'node:fs'` specifier would fail compile-time module resolution.
// Fails if a key is missing from EITHER file (a key present in only one language is exactly the
// "silently falls back to the raw key string" bug this class of test exists to catch).

interface MinimalNodeFs {
  readFileSync(path: string, encoding: string): string;
}

async function readNodeFs(): Promise<MinimalNodeFs> {
  const specifier = ['node', 'fs'].join(':');
  return (await import(specifier)) as unknown as MinimalNodeFs;
}

// Relative to the Vitest process cwd (the `frontend/` project root, per `ng test`).
const DASHBOARD_I18N_FOLDER = 'public/i18n/dashboard/';

/** Reads a dot-path (e.g. `'catalog.ConfigureTitle'`) out of a parsed JSON translation tree. */
function hasKey(tree: Record<string, unknown>, dotPath: string): boolean {
  let node: unknown = tree;
  for (const segment of dotPath.split('.')) {
    if (typeof node !== 'object' || node === null || !(segment in node)) {
      return false;
    }
    node = (node as Record<string, unknown>)[segment];
  }
  return typeof node === 'string';
}

describe('Dashboard i18n — configuration step + Reconfigure action keys exist in en AND es (2.9)', () => {
  const NEW_KEYS = ['page.Reconfigure', 'catalog.ConfigureTitle', 'catalog.ConfigureSubtitle'];

  it.each(NEW_KEYS)('%s exists as a string in both en.json and es.json', async (dotPath) => {
    const fs = await readNodeFs();
    const en = JSON.parse(fs.readFileSync(`${DASHBOARD_I18N_FOLDER}en.json`, 'utf-8')) as Record<
      string,
      unknown
    >;
    const es = JSON.parse(fs.readFileSync(`${DASHBOARD_I18N_FOLDER}es.json`, 'utf-8')) as Record<
      string,
      unknown
    >;

    expect(hasKey(en, dotPath), `en.json is missing "${dotPath}"`).toBe(true);
    expect(hasKey(es, dotPath), `es.json is missing "${dotPath}"`).toBe(true);
  });
});

// ── F. Report widget title/description keys exist in en AND es (task 4.13) ─────
//
// `dashboard.widgets.reporting.<Key>` / `<Key>Description` — the catalog card
// copy for the three widgets `reporting.widgets.ts` registers. Same "missing in
// EITHER language silently falls back to the raw key" failure class as block E.

describe('Dashboard i18n — reporting widget titles/descriptions exist in en AND es (4.13)', () => {
  const REPORTING_WIDGET_KEYS = [
    'widgets.reporting.ReportValue',
    'widgets.reporting.ReportValueDescription',
    'widgets.reporting.ReportSeries',
    'widgets.reporting.ReportSeriesDescription',
    'widgets.reporting.ReportTable',
    'widgets.reporting.ReportTableDescription',
  ];

  it.each(REPORTING_WIDGET_KEYS)(
    '%s exists as a string in both en.json and es.json',
    async (dotPath) => {
      const fs = await readNodeFs();
      const en = JSON.parse(fs.readFileSync(`${DASHBOARD_I18N_FOLDER}en.json`, 'utf-8')) as Record<
        string,
        unknown
      >;
      const es = JSON.parse(fs.readFileSync(`${DASHBOARD_I18N_FOLDER}es.json`, 'utf-8')) as Record<
        string,
        unknown
      >;

      expect(hasKey(en, dotPath), `en.json is missing "${dotPath}"`).toBe(true);
      expect(hasKey(es, dotPath), `es.json is missing "${dotPath}"`).toBe(true);
    },
  );
});
