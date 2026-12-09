/**
 * Tests for `<au-widget-catalog-dialog>` — the "add a widget" catalog dialog, extended
 * (design D4, tasks 2.7/2.8) with a per-instance configuration step for widgets that
 * declare a config contract (design D3), reused for both the ADD flow and the
 * "Reconfigure" flow on an already-placed instance.
 *
 * Every assertion is written to FAIL if the corresponding behavior regresses:
 *   - A. Widget WITHOUT a contract: selecting it emits the item immediately, config: null,
 *        no configuration step ever shown.
 *   - B. Widget WITH a contract (ADD flow): selecting it shows the configuration step
 *        (the widget list is replaced), the lazily-loaded editor is mounted with the
 *        initial config (null for a new item), confirming emits the item WITH the
 *        confirmed configuration, cancelling emits NOTHING and returns to the list.
 *   - C. Reconfigure flow (`reconfigureItem` input): skips the list entirely, preloads the
 *        editor with the INSTANCE's stored config, confirming emits `reconfigured` (not
 *        `widgetSelected`) with `{ itemId, config }`, cancelling emits `closed` and nothing
 *        else (geometry/other instances are the page's concern, not this dialog's).
 */
import '@angular/compiler';
import { Component, input, output, signal, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AURORA_WIDGET, CurrentAccountService, type AuroraWidgetDef } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { WidgetCatalogDialogComponent } from './widget-catalog-dialog.component';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const span = {
  minCols: 2,
  maxCols: 6,
  minRows: 2,
  maxRows: 4,
  defaultCols: 3,
  defaultRows: 2,
};

/** A stub editor component satisfying the design D4 protocol: `config` input, two outputs. */
@Component({ selector: 'stub-editor', template: '<span>stub-editor</span>' })
class StubEditorComponent {
  readonly config = input<unknown>(null);
  readonly confirmed = output<unknown>();
  readonly cancelled = output<void>();
}

function makeWidget(id: string): AuroraWidgetDef {
  return {
    id,
    translation: `widget.${id}.Title`,
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(class StubWidget {}),
    span,
  };
}

function makeConfigurableWidget(id: string): AuroraWidgetDef {
  return {
    id,
    translation: `widget.${id}.Title`,
    iconUrl: 'https://example.test/icon.svg',
    component: () => Promise.resolve(class StubWidget {}),
    span,
    config: {
      version: 1,
      validateConfig: () => ({ valid: true }),
      editor: () => Promise.resolve(StubEditorComponent),
    },
  };
}

class FakeCurrentAccount implements CurrentAccountService {
  readonly permissions: Signal<readonly string[]> = signal<readonly string[]>([]);
  readonly permissionsLoaded: Signal<boolean> = signal(true);
  readonly displayName: Signal<string> = signal('');
  readonly email: Signal<string> = signal('');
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

function setup(widgets: AuroraWidgetDef[]) {
  TestBed.configureTestingModule({
    imports: [
      WidgetCatalogDialogComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      { provide: CurrentAccountService, useClass: FakeCurrentAccount },
      ...widgets.map((w) => ({ provide: AURORA_WIDGET, useValue: w, multi: true })),
    ],
  });
  const fixture = TestBed.createComponent(WidgetCatalogDialogComponent);
  return fixture;
}

const queryWidgetCard = (fixture: ReturnType<typeof setup>) =>
  fixture.debugElement.query(By.css('button.group'));
const queryStubEditor = (fixture: ReturnType<typeof setup>) =>
  fixture.debugElement.query(By.css('stub-editor'));

// ── A. Widget WITHOUT a contract ────────────────────────────────────────────────

describe('WidgetCatalogDialogComponent — widget without a config contract (2.7)', () => {
  it('emits the item immediately with config: null, never showing a configuration step', async () => {
    const widget = makeWidget('iam.kpi');
    const fixture = setup([widget]);
    const emitted: unknown[] = [];
    fixture.componentInstance.widgetSelected.subscribe((item) => emitted.push(item));

    fixture.detectChanges();
    await fixture.whenStable();

    queryWidgetCard(fixture)!.nativeElement.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emitted).toEqual([expect.objectContaining({ widgetId: 'iam.kpi', config: null })]);
    // No configuration step for a widget with no contract — it never enters "configuring" state.
    expect(queryStubEditor(fixture)).toBeNull();
  });
});

// ── Search ──────────────────────────────────────────────────────────────────────

describe('WidgetCatalogDialogComponent — search', () => {
  it('matches the term against the translated description as well as the title', async () => {
    TestBed.configureTestingModule({
      imports: [
        WidgetCatalogDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              widget: {
                load: { Title: 'Queue load', Description: 'Current load of every queue' },
                hourly: { Title: 'Hourly occupancy', Description: 'Occupancy of each queue' },
                accounts: { Title: 'Active accounts', Description: 'Number of accounts' },
              },
            },
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
      providers: [
        { provide: CurrentAccountService, useClass: FakeCurrentAccount },
        ...['load', 'hourly', 'accounts'].map((id) => ({
          provide: AURORA_WIDGET,
          useValue: { ...makeWidget(id), description: `widget.${id}.Description` },
          multi: true,
        })),
      ],
    });
    const fixture = TestBed.createComponent(WidgetCatalogDialogComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.searchTerm.set('queue');

    expect(fixture.componentInstance.filteredWidgets().map((w) => w.id)).toEqual([
      'load',
      'hourly',
    ]);
  });
});

// ── B. Widget WITH a contract — ADD flow ────────────────────────────────────────

describe('WidgetCatalogDialogComponent — widget with a config contract, ADD flow (2.7/2.8)', () => {
  it('shows the configuration step (editor mounted) instead of emitting immediately', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);
    const emitted: unknown[] = [];
    fixture.componentInstance.widgetSelected.subscribe((item) => emitted.push(item));

    fixture.detectChanges();
    await fixture.whenStable();

    queryWidgetCard(fixture)!.nativeElement.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Selecting a configurable widget must NOT emit immediately — it opens the editor first.
    expect(emitted).toEqual([]);
    expect(queryStubEditor(fixture)).not.toBeNull();
  });

  it('emits the item with the CONFIRMED configuration when the editor confirms', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);
    const emitted: unknown[] = [];
    fixture.componentInstance.widgetSelected.subscribe((item) => emitted.push(item));

    fixture.detectChanges();
    await fixture.whenStable();
    queryWidgetCard(fixture)!.nativeElement.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editorDebugEl = queryStubEditor(fixture)!;
    const editor = editorDebugEl.injector.get(StubEditorComponent);
    editor.confirmed.emit({ version: 1, reportId: 'R1' });
    fixture.detectChanges();

    expect(emitted).toEqual([
      expect.objectContaining({
        widgetId: 'reporting.report-value',
        config: { version: 1, reportId: 'R1' },
      }),
    ]);
  });

  it('emits NOTHING on cancel and returns to the widget list', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);
    const emitted: unknown[] = [];
    fixture.componentInstance.widgetSelected.subscribe((item) => emitted.push(item));

    fixture.detectChanges();
    await fixture.whenStable();
    queryWidgetCard(fixture)!.nativeElement.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editor = queryStubEditor(fixture)!.injector.get(StubEditorComponent);
    editor.cancelled.emit();
    fixture.detectChanges();

    expect(emitted).toEqual([]);
    // Back to the list: the widget card is visible again, the editor is gone.
    expect(queryStubEditor(fixture)).toBeNull();
    expect(queryWidgetCard(fixture)).not.toBeNull();
  });
});

// ── C. Reconfigure flow (`reconfigureItem` input) ──────────────────────────────

describe('WidgetCatalogDialogComponent — reconfigureItem input, RECONFIGURE flow (2.8)', () => {
  it('skips the list and preloads the editor with the instance’s stored config', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);

    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('reconfigureItem', {
        itemId: 'item-1',
        widget,
        config: { version: 1, reportId: 'R1' },
      });
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // No list card for this (or any) widget — the dialog jumped straight to the editor.
    expect(queryWidgetCard(fixture)).toBeNull();
    const editorDebugEl = queryStubEditor(fixture)!;
    expect(editorDebugEl).not.toBeNull();
    const editor = editorDebugEl.injector.get(StubEditorComponent);
    expect(editor.config()).toEqual({ version: 1, reportId: 'R1' });
  });

  it('confirming emits `reconfigured` with { itemId, config } and NOT `widgetSelected`', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);
    const reconfigured: unknown[] = [];
    const selected: unknown[] = [];
    fixture.componentInstance.reconfigured.subscribe((event) => reconfigured.push(event));
    fixture.componentInstance.widgetSelected.subscribe((item) => selected.push(item));

    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('reconfigureItem', {
        itemId: 'item-1',
        widget,
        config: { version: 1, reportId: 'R1' },
      });
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editor = queryStubEditor(fixture)!.injector.get(StubEditorComponent);
    editor.confirmed.emit({ version: 1, reportId: 'R2' });
    fixture.detectChanges();

    expect(reconfigured).toEqual([{ itemId: 'item-1', config: { version: 1, reportId: 'R2' } }]);
    expect(selected).toEqual([]);
  });

  it('cancelling emits `closed` and nothing else', async () => {
    const widget = makeConfigurableWidget('reporting.report-value');
    const fixture = setup([widget]);
    const closed: unknown[] = [];
    const reconfigured: unknown[] = [];
    fixture.componentInstance.closed.subscribe(() => closed.push(true));
    fixture.componentInstance.reconfigured.subscribe((event) => reconfigured.push(event));

    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('reconfigureItem', {
        itemId: 'item-1',
        widget,
        config: { version: 1, reportId: 'R1' },
      });
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const editor = queryStubEditor(fixture)!.injector.get(StubEditorComponent);
    editor.cancelled.emit();
    fixture.detectChanges();

    expect(closed).toEqual([true]);
    expect(reconfigured).toEqual([]);
  });
});
