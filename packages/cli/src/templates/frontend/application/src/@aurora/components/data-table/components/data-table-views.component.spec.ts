import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { of } from 'rxjs';
import type { UrlWorkingStateBinding } from '../../../composables/presets/use-url-working-state';
import { CurrentAccountService } from '../../../modules/authentication/shared/current-account.service';
import { layoutPinningToEngine } from '../lib/column-layout-pinning';
import { encodeFilterTree } from '../lib/filter-tree-codec';
import type { WorkingStateParams } from '../lib/parse-working-state';
import { buildViewState } from '../lib/table-view-state';
import type { ColumnLayout } from '../services/data-table-layout-store';
import {
  DataTableViewsStore,
  type SavedTableView,
  type TableViewsSnapshot,
} from '../services/data-table-views-store';
import type { FilterableColumn, FilterTree } from '../types';
import { DataTableViews, type ViewsColumnToggle } from './data-table-views.component';

vi.mock('@spartan-ng/brain/sonner', () => ({ toast: { warning: vi.fn(), success: vi.fn() } }));

const TRANSLATIONS = {
  TableViews: {
    Views: 'Views',
    MyViews: 'My views',
    TeamViews: 'Team views',
    DefaultView: 'Default view',
    SaveCurrent: 'Save current view…',
    SaveChanges: 'Save changes to the view',
    ShareWithTeam: 'Share with the team',
    SaveTitle: 'Save view',
    EditTitle: 'Edit view',
    SaveDescription: 'Filters, visible columns, their order and the sort are saved.',
    Name: 'View name',
    NamePlaceholder: 'e.g. Open orders of this week',
    ShareHelp: 'Visible to the users of your team. Only you can edit it.',
    Tenant: 'Tenant',
    Content: 'View content',
    NoFilters: 'No filters',
    VisibleColumns: '{{count}} visible columns',
    VisibleColumn: '1 visible column',
    SortBy: 'sorted by {{column}}',
    SortByDescending: 'sorted by {{column}}, descending',
    NoSort: 'no sort',
    Active: 'Active',
    Modified: 'Modified',
    Edit: 'Edit',
    Delete: 'Delete',
    DeleteConfirm: 'Delete the view "{{name}}"?',
    DeleteSharedWarning: 'Other users will stop seeing it.',
    UnknownColumnsDropped: 'Some columns were ignored.',
    Saved: 'View saved.',
  },
  Close: 'Close',
  Columns: 'Columns',
  Cancel: 'Cancel',
  Save: 'Save',
  Contains: 'contains',
};

const TABLE_ID = 'iam.tag.list';
const ME = 'account-me';
const OTHER = 'account-other';

const FILTERABLE: FilterableColumn[] = [
  { key: 'name', label: 'Name', filter: { type: 'text' }, operators: ['contains'] },
];
const TOGGLE_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
  { key: 'createdAt', label: 'Created at' },
];

const DECLARED: ColumnLayout = {
  columnPinning: { left: [], right: [] },
  columnVisibility: {},
  columnOrder: ['name', 'status', 'createdAt'],
};

const NAME_TREE: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'acme' }] };
const NAME_FILTER = encodeFilterTree(NAME_TREE);

function view(id: string, overrides: Partial<SavedTableView> = {}): SavedTableView {
  return {
    id,
    name: id.toUpperCase(),
    isShared: false,
    tenantId: null,
    ownerAccountId: ME,
    state: { filter: NAME_FILTER, sort: '-createdAt', columns: DECLARED },
    ...overrides,
  };
}

const VIEW_A = view('a');
const VIEW_B = view('b');
const VIEW_T = view('t', { isShared: true, tenantId: 'tenant-1', ownerAccountId: OTHER });

interface RenderOptions {
  available?: boolean;
  views?: SavedTableView[];
  activeViewId?: string | null;
  params?: WorkingStateParams;
  permissions?: string[];
  tenants?: { id: string; name: string }[];
  layout?: ColumnLayout;
  entryView?: SavedTableView;
}

describe('DataTableViews', () => {
  let fixture: ComponentFixture<DataTableViews>;

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    globalThis.IntersectionObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  });

  beforeEach(() => {
    vi.mocked(toast.warning).mockClear();
    vi.mocked(toast.success).mockClear();
  });

  afterEach(() => {
    document.body
      .querySelectorAll('.cdk-overlay-container')
      .forEach((node) => node.replaceChildren());
  });

  async function flush(): Promise<void> {
    for (let pass = 0; pass < 3; pass += 1) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    fixture.detectChanges();
  }

  async function render(options: RenderOptions = {}) {
    const snapshot: TableViewsSnapshot = {
      views: options.views ?? [VIEW_A, VIEW_B, VIEW_T],
      activeViewId: options.activeViewId ?? null,
    };
    const store = {
      available: options.available ?? true,
      create: vi.fn((_tableId: string, input: { name: string }) => of(view('created', input))),
      update: vi.fn((input: { id: string; name: string }) => of(view(input.id, input))),
      delete: vi.fn(() => of(undefined)),
    };
    const permissions = new Set(options.permissions ?? []);
    const tenants = signal(options.tenants ?? []);
    const account = {
      accountId: signal<string | null>(ME),
      tenants,
      hasPermission: (permission: string) => permissions.has(permission),
    };
    const layoutState = signal(
      options.layout ?? {
        columnPinning: { left: [], right: [] },
        columnVisibility: {},
        columnOrder: [],
      },
    );
    const toggle = {
      columns: signal(TOGGLE_COLUMNS),
      table: signal({
        atoms: {
          columnPinning: {
            get: () => layoutPinningToEngine(layoutState().columnPinning),
          },
          columnVisibility: { get: () => layoutState().columnVisibility },
          columnOrder: { get: () => layoutState().columnOrder },
        },
      }),
      declaredLayout: vi.fn(() => DECLARED),
      applyLayout: vi.fn((): readonly string[] => []),
      reset: vi.fn(),
    } satisfies ViewsColumnToggle;
    const workingState = {
      pending: signal(false),
      activeViewId: signal<string | null>(options.activeViewId ?? null),
      views: signal<TableViewsSnapshot | undefined>(snapshot),
      entryView: signal<SavedTableView | undefined>(options.entryView),
      params: signal<WorkingStateParams>(options.params ?? {}),
      applyView: vi.fn(),
      markActive: vi.fn(),
      reloadViews: vi.fn(),
    } satisfies UrlWorkingStateBinding;

    TestBed.configureTestingModule({
      imports: [
        DataTableViews,
        TranslocoTestingModule.forRoot({
          langs: { en: TRANSLATIONS },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
      providers: [
        { provide: DataTableViewsStore, useValue: store },
        { provide: CurrentAccountService, useValue: account },
      ],
    });
    fixture = TestBed.createComponent(DataTableViews);
    fixture.componentRef.setInput('tableId', TABLE_ID);
    fixture.componentRef.setInput('workingState', workingState);
    fixture.componentRef.setInput('columnToggle', toggle);
    fixture.componentRef.setInput('columns', FILTERABLE);
    await flush();
    return { store, toggle, workingState, layoutState, account };
  }

  const root = () => fixture.nativeElement as HTMLElement;
  const body = () => document.body;
  const q = (selector: string) => body().querySelector<HTMLElement>(selector);
  const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
  const click = async (selector: string) => {
    const element = q(selector);
    if (element === null) throw new Error(`Nothing matches ${selector}`);
    element.click();
    await flush();
  };
  const openMenu = () => click('[data-views-trigger]');
  const rowIds = () =>
    [...body().querySelectorAll('[data-view-id]')].map((row) => row.getAttribute('data-view-id'));
  const typeName = async (value: string) => {
    const input = q('[data-views-name]') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };
  const control = <K extends 'nameControl' | 'shareControl' | 'tenantControl'>(name: K) =>
    (fixture.componentInstance as unknown as Record<K, { setValue(value: unknown): void }>)[name];

  it('renders nothing when the application binds no views store', async () => {
    await render({ available: false });

    expect(root().querySelector('[data-views-trigger]')).toBeNull();
    expect(root().textContent?.trim()).toBe('');
  });

  describe('the selector', () => {
    it('groups the views: «Mis vistas» with the default first, «Del equipo» after', async () => {
      await render();
      await openMenu();

      expect(rowIds()).toEqual(['default', 'a', 'b', 't']);
      expect(text('[data-views-group=mine]')).toBe('My views');
      expect(text('[data-views-group=team]')).toBe('Team views');
      const position = (selector: string) => q(selector) as Node;
      const before = (first: Node, second: Node) =>
        Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(before(position('[data-views-group=mine]'), position('[data-view-id=default]'))).toBe(
        true,
      );
      expect(before(position('[data-view-id=b]'), position('[data-views-group=team]'))).toBe(true);
      expect(before(position('[data-views-group=team]'), position('[data-view-id=t]'))).toBe(true);
      expect(text('[data-view-id=default]')).toContain('Default view');
    });

    it('omits the team group when no view is shared', async () => {
      await render({ views: [VIEW_A] });
      await openMenu();

      expect(q('[data-views-group=team]')).toBeNull();
    });

    it('marks «Vista predeterminada» as active when no view was chosen', async () => {
      await render();
      await openMenu();

      expect(text('[data-view-id=default]')).toContain('Active');
      expect(text('[data-view-id=a]')).not.toContain('Active');
    });

    it('marks the active view and no other entry', async () => {
      await render({ activeViewId: 'a' });
      await openMenu();

      expect(text('[data-view-id=a]')).toContain('Active');
      expect(text('[data-view-id=default]')).not.toContain('Active');
      expect(text('[data-view-id=b]')).not.toContain('Active');
      expect(text('[data-views-trigger]')).toContain('A');
    });

    it('marks the active view as modified only when the list differs from it', async () => {
      const matching = { filter: NAME_FILTER, sort: '-createdAt' };
      const { workingState } = await render({ activeViewId: 'a', params: matching });
      await openMenu();
      expect(q('[data-views-modified-badge]')).toBeNull();
      expect(q('[data-views-modified]')).toBeNull();

      workingState.params.set({ ...matching, sort: 'name' });
      await flush();

      expect(text('[data-view-id=a] [data-views-modified-badge]')).toBe('Modified');
      expect(q('[data-view-id=b] [data-views-modified-badge]')).toBeNull();
      expect(q('[data-views-trigger] [data-views-modified]')).not.toBeNull();
    });

    it('ignores search, page and size for the modified mark', async () => {
      await render({
        activeViewId: 'a',
        params: { filter: NAME_FILTER, sort: '-createdAt', search: 'x', page: '3', size: '50' },
      });

      expect(q('[data-views-modified]')).toBeNull();
    });

    it('marks «Vista predeterminada» as modified against the declared layout', async () => {
      const { workingState } = await render({ params: {} });
      expect(q('[data-views-modified]')).toBeNull();

      workingState.params.set({ filter: NAME_FILTER });
      await flush();
      await openMenu();

      expect(text('[data-view-id=default] [data-views-modified-badge]')).toBe('Modified');
    });

    it('does not read an untouched layout as modified for «Vista predeterminada»', async () => {
      // The toggle's state order is [] until the user reorders: the natural declared order.
      await render({ layout: { ...DECLARED, columnOrder: [] } });

      expect(q('[data-views-modified]')).toBeNull();
    });
  });

  describe('the trigger and the menu markup', () => {
    const icon = (row: string) =>
      q(`[data-view-id=${row}] [data-views-icon]`)?.getAttribute('data-views-icon');

    it('shows the layout icon, the view name and a chevron on the trigger', async () => {
      await render({ activeViewId: 'a', params: { filter: NAME_FILTER, sort: '-createdAt' } });

      const trigger = q('[data-views-trigger]') as HTMLElement;
      expect(
        trigger.querySelector('[data-views-trigger-icon]')?.getAttribute('data-views-trigger-icon'),
      ).toBe('lucideBookmark');
      expect(trigger.querySelector('ng-icon[name=lucideChevronDown]')).not.toBeNull();
      expect(text('[data-views-trigger]')).toContain('A');
    });

    it('follows the kind of the active view in the trigger icon', async () => {
      const triggerIcon = () =>
        q('[data-views-trigger-icon]')?.getAttribute('data-views-trigger-icon');

      const { workingState } = await render();
      expect(triggerIcon()).toBe('lucideLayoutList');

      workingState.activeViewId.set('a');
      await flush();
      expect(triggerIcon()).toBe('lucideBookmark');

      workingState.activeViewId.set('t');
      await flush();
      expect(triggerIcon()).toBe('lucideUsers');
    });

    it('shows the default view name on the trigger when no view is active', async () => {
      await render();

      expect(text('[data-views-trigger]')).toContain('Default view');
    });

    it('marks a modified view with an amber dot and a screen-reader label', async () => {
      await render({ activeViewId: 'a', params: { sort: 'name' } });

      const dot = q('[data-views-trigger] [data-views-modified]') as HTMLElement;
      expect(dot.className).toContain('bg-amber-500');
      expect(text('[data-views-trigger]')).toContain('Modified');
    });

    it('puts a check in the leading slot of the active entry only', async () => {
      await render({ activeViewId: 'a' });
      await openMenu();

      expect(icon('a')).toBe('lucideCheck');
      expect(icon('b')).toBe('lucideBookmark');
      expect(icon('t')).toBe('lucideUsers');
      expect(icon('default')).toBe('lucideLayoutList');
    });

    it('checks «Vista predeterminada» when it is the active one', async () => {
      await render();
      await openMenu();

      expect(icon('default')).toBe('lucideCheck');
      expect(icon('a')).toBe('lucideBookmark');
    });

    it('checks an active shared view in place of the users icon', async () => {
      await render({ activeViewId: 't' });
      await openMenu();

      expect(icon('t')).toBe('lucideCheck');
    });

    it('draws every leading icon the same size, muted, with the label in the normal color', async () => {
      await render({ activeViewId: 'a' });
      await openMenu();

      for (const row of ['default', 'a', 'b', 't']) {
        const slot = q(`[data-view-id=${row}] [data-views-icon]`) as HTMLElement;
        expect(slot.className).toContain('text-muted-foreground');
        expect(slot.className).toContain('text-[length:--spacing(4)]');
        const label = q(`[data-view-id=${row}] [data-views-label]`) as HTMLElement;
        expect(label.className).not.toContain('text-muted-foreground');
      }
    });

    it('left-aligns every label right after its icon: a button centers its text by default', async () => {
      await render({ activeViewId: 'a' });
      await openMenu();

      for (const row of ['default', 'a', 'b', 't']) {
        const item = q(`[data-view-id=${row}]`) as HTMLElement;
        expect(item.classList.contains('text-left')).toBe(true);
        expect(item.firstElementChild?.hasAttribute('data-views-icon')).toBe(true);
        expect(item.querySelector('[data-views-label]')?.previousElementSibling).toBe(
          item.firstElementChild,
        );
      }
    });

    it('pushes edit and delete to the far right in their own group', async () => {
      await render();
      await openMenu();

      const actions = q('[data-view-actions]') as HTMLElement;
      expect(actions.classList.contains('ml-auto')).toBe(true);
      expect(actions.querySelector('[data-view-edit=a]')).not.toBeNull();
      expect(actions.querySelector('[data-view-delete=a]')).not.toBeNull();
    });

    it('ends the menu with the save entries, the plus and save icons on them', async () => {
      await render({ activeViewId: 'a', params: { sort: 'name' } });
      await openMenu();

      const entries = [
        ...body().querySelectorAll('[data-views-save-new], [data-views-save-changes]'),
      ];
      expect(entries.map((entry) => entry.hasAttribute('data-views-save-new'))).toEqual([
        true,
        false,
      ]);
      expect(q('[data-views-save-new] ng-icon[name=lucidePlus]')).not.toBeNull();
      expect(q('[data-views-save-changes] ng-icon[name=lucideSave]')).not.toBeNull();
    });

    it('reveals edit and delete on hover or focus of the row, keeping them reachable', async () => {
      await render();
      await openMenu();

      for (const selector of ['[data-view-edit=a]', '[data-view-delete=a]']) {
        const className = q(selector)?.className ?? '';
        expect(className).toContain('group-hover/row:opacity-100');
        expect(className).toContain('group-focus-within/row:opacity-100');
        expect(q(selector)?.classList.contains('hidden')).toBe(false);
      }
    });
  });

  describe('choosing', () => {
    it('applies the view and its columns and warns about the dropped ones', async () => {
      const { workingState, toggle } = await render();
      toggle.applyLayout.mockReturnValue(['ghost']);
      await openMenu();

      await click('[data-view-id=a]');

      expect(workingState.applyView).toHaveBeenCalledWith(VIEW_A);
      expect(toggle.applyLayout).toHaveBeenCalledWith(VIEW_A.state.columns);
      expect(toast.warning).toHaveBeenCalledWith('Some columns were ignored.');
    });

    it('does not warn when every column exists', async () => {
      const { toggle } = await render();
      await openMenu();

      await click('[data-view-id=a]');

      expect(toggle.applyLayout).toHaveBeenCalledTimes(1);
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it('leaves the columns alone for a view saved without them', async () => {
      const noColumns = view('n', { state: { filter: NAME_FILTER } });
      const { workingState, toggle } = await render({ views: [noColumns] });
      await openMenu();

      await click('[data-view-id=n]');

      expect(workingState.applyView).toHaveBeenCalledWith(noColumns);
      expect(toggle.applyLayout).not.toHaveBeenCalled();
    });

    it('«Vista predeterminada» clears filter and sort and resets the columns', async () => {
      const { workingState, toggle } = await render({ activeViewId: 'a' });
      await openMenu();

      await click('[data-view-id=default]');

      expect(workingState.applyView).toHaveBeenCalledWith(null);
      expect(toggle.reset).toHaveBeenCalledTimes(1);
      expect(toggle.applyLayout).not.toHaveBeenCalled();
    });
  });

  describe('the view a new session started from', () => {
    it('applies its columns through the same path as a choice', async () => {
      const { toggle, workingState } = await render({ entryView: VIEW_A });

      expect(toggle.applyLayout).toHaveBeenCalledTimes(1);
      expect(toggle.applyLayout).toHaveBeenCalledWith(VIEW_A.state.columns);
      expect(workingState.applyView).not.toHaveBeenCalled();
    });

    it('warns about the dropped columns', async () => {
      const probe = await render();
      probe.toggle.applyLayout.mockReturnValue(['ghost']);
      probe.workingState.entryView.set(VIEW_A);
      await flush();

      expect(toast.warning).toHaveBeenCalledWith('Some columns were ignored.');
    });

    it('applies the columns when the entry view is set after the first render', async () => {
      const { toggle, workingState } = await render();
      expect(toggle.applyLayout).not.toHaveBeenCalled();

      workingState.entryView.set(VIEW_A);
      await flush();

      expect(toggle.applyLayout).toHaveBeenCalledWith(VIEW_A.state.columns);
    });

    it('leaves the toggle on the declared columns for a view saved without them', async () => {
      const noColumns = view('n', { state: { filter: NAME_FILTER } });
      const { toggle } = await render({ entryView: noColumns });

      expect(toggle.applyLayout).not.toHaveBeenCalled();
      expect(toggle.reset).not.toHaveBeenCalled();
    });

    it('does not touch the toggle when the session started from no view', async () => {
      const { toggle } = await render();

      expect(toggle.applyLayout).not.toHaveBeenCalled();
      expect(toggle.reset).not.toHaveBeenCalled();
    });
  });

  describe('«Guardar vista actual…»', () => {
    const params = { filter: NAME_FILTER, sort: '-createdAt' };

    it('lays the dialog out: title, description, name field and footer', async () => {
      await render({ params });
      await openMenu();

      await click('[data-views-save-new]');

      expect(text('[data-views-dialog] h3')).toBe('Save view');
      expect(text('[data-views-dialog] p')).toContain('Filters, visible columns');
      expect(text('[data-views-dialog] label')).toBe('View name');
      expect((q('[data-views-name]') as HTMLInputElement).placeholder).toBe(
        'e.g. Open orders of this week',
      );
      expect(text('[data-views-submit]')).toBe('Save');
    });

    it('keeps Save disabled while the name is blank and never saves a blank name', async () => {
      const { store } = await render({ params });
      await openMenu();
      await click('[data-views-save-new]');

      expect((q('[data-views-submit]') as HTMLButtonElement).disabled).toBe(true);
      await typeName('   ');
      expect((q('[data-views-submit]') as HTMLButtonElement).disabled).toBe(true);
      // Enter in the input submits the form without the button.
      (q('#table-view-form') as HTMLFormElement).dispatchEvent(new Event('submit'));
      await flush();

      expect(store.create).not.toHaveBeenCalled();
      expect(q('[data-views-dialog]')).not.toBeNull();

      await typeName('Open');
      expect((q('[data-views-submit]') as HTMLButtonElement).disabled).toBe(false);
    });

    it('saves a personal view with the current filter, sort and columns, and activates it', async () => {
      const layout: ColumnLayout = {
        columnPinning: { left: [], right: [] },
        columnVisibility: { status: false },
        columnOrder: ['createdAt', 'name', 'status'],
      };
      const { store, workingState } = await render({ params, layout });
      await openMenu();
      await click('[data-views-save-new]');

      await typeName('Open invoices');
      await click('[data-views-submit]');

      expect(store.create).toHaveBeenCalledWith(TABLE_ID, {
        name: 'Open invoices',
        isShared: false,
        tenantId: null,
        state: buildViewState(params, layout),
      });
      expect(workingState.reloadViews).toHaveBeenCalledTimes(1);
      expect(workingState.markActive).toHaveBeenCalledWith('created');
      expect(toast.success).toHaveBeenCalledWith('View saved.');
      expect(q('[data-views-dialog]')).toBeNull();
    });

    it('never saves search, page or size', async () => {
      const { store } = await render({ params: { ...params, search: 'x', page: '3', size: '50' } });
      await openMenu();
      await click('[data-views-save-new]');

      await typeName('V');
      await click('[data-views-submit]');

      const input = store.create.mock.calls[0][1] as unknown as { state: object };
      expect(Object.keys(input.state).sort()).toEqual(['columns', 'filter', 'sort']);
    });

    it('summarizes filter, visible columns and sort in one line', async () => {
      await render({
        params,
        layout: { ...DECLARED, columnVisibility: { status: false } },
      });
      await openMenu();

      await click('[data-views-save-new]');

      const line = text('[data-views-summary-line]');
      expect(line).toContain('acme');
      expect(line).toMatch(/ · 2 visible columns · sorted by Created at, descending$/);
      expect(text('[data-views-summary]')).toContain('View content');
    });

    it('uses the singular for a single visible column', async () => {
      await render({
        params,
        layout: { ...DECLARED, columnVisibility: { status: false, name: false } },
      });
      await openMenu();

      await click('[data-views-save-new]');

      expect(text('[data-views-summary-line]')).toContain(' · 1 visible column · ');
    });

    it('names the sort column alone when the sort is ascending', async () => {
      await render({ params: { sort: 'name' } });
      await openMenu();

      await click('[data-views-save-new]');

      expect(text('[data-views-summary-line]')).toMatch(/ · sorted by Name$/);
    });

    it('says no filters and no sort for a plain list', async () => {
      await render({ params: {} });
      await openMenu();

      await click('[data-views-save-new]');

      expect(text('[data-views-summary-line]')).toBe('No filters · 3 visible columns · no sort');
    });

    it('titles the update variants «Edit view»', async () => {
      await render({ activeViewId: 'a', params: { sort: 'name' } });
      await openMenu();

      await click('[data-views-save-changes]');

      expect(text('[data-views-dialog] h3')).toBe('Edit view');
    });
  });

  describe('sharing', () => {
    const SHARE = 'tools.tableView.share';
    const T1 = { id: 'tenant-1', name: 'Tenant one' };
    const T2 = { id: 'tenant-2', name: 'Tenant two' };

    async function openSave(options: RenderOptions) {
      const result = await render({ params: { sort: 'name' }, ...options });
      await openMenu();
      await click('[data-views-save-new]');
      return result;
    }

    it('explains the share switch with a helper line', async () => {
      await openSave({ permissions: [SHARE], tenants: [T1] });

      expect(text('[data-views-share-help]')).toBe(
        'Visible to the users of your team. Only you can edit it.',
      );
    });

    it('offers no switch without the share permission', async () => {
      await openSave({ tenants: [T1] });

      expect(q('[data-views-share]')).toBeNull();
    });

    it('offers no switch without a direct tenant', async () => {
      await openSave({ permissions: [SHARE], tenants: [] });

      expect(q('[data-views-share]')).toBeNull();
    });

    it('with one tenant shows no selector and shares in that tenant', async () => {
      const { store } = await openSave({ permissions: [SHARE], tenants: [T1] });
      expect(q('[data-views-share]')).not.toBeNull();

      control('shareControl').setValue(true);
      await flush();
      expect(q('[data-views-tenant]')).toBeNull();
      await typeName('Shared');
      await click('[data-views-submit]');

      expect(store.create).toHaveBeenCalledWith(
        TABLE_ID,
        expect.objectContaining({ isShared: true, tenantId: 'tenant-1' }),
      );
    });

    it('with several tenants shows the selector only once sharing is on', async () => {
      const { store } = await openSave({ permissions: [SHARE], tenants: [T1, T2] });
      expect(q('[data-views-tenant]')).toBeNull();

      control('shareControl').setValue(true);
      await flush();
      expect(q('[data-views-tenant]')).not.toBeNull();
      control('tenantControl').setValue('tenant-2');
      await typeName('Shared');
      await click('[data-views-submit]');

      expect(store.create).toHaveBeenCalledWith(
        TABLE_ID,
        expect.objectContaining({ isShared: true, tenantId: 'tenant-2' }),
      );
    });

    it('saves a personal view, with no tenant, when sharing stays off', async () => {
      const { store } = await openSave({ permissions: [SHARE], tenants: [T1, T2] });

      await typeName('Mine');
      await click('[data-views-submit]');

      expect(store.create).toHaveBeenCalledWith(
        TABLE_ID,
        expect.objectContaining({ isShared: false, tenantId: null }),
      );
    });
  });

  describe('«Guardar cambios en la vista»', () => {
    const modifiedParams = { filter: NAME_FILTER, sort: 'name' };

    it('is offered on an editable, modified stored view', async () => {
      await render({ activeViewId: 'a', params: modifiedParams });
      await openMenu();

      expect(q('[data-views-save-changes]')).not.toBeNull();
    });

    it('is not offered while the list matches the view', async () => {
      await render({ activeViewId: 'a', params: { filter: NAME_FILTER, sort: '-createdAt' } });
      await openMenu();

      expect(q('[data-views-save-changes]')).toBeNull();
    });

    it('is not offered on «Vista predeterminada», even modified', async () => {
      await render({ params: modifiedParams });
      await openMenu();

      expect(q('[data-views-save-changes]')).toBeNull();
      expect(q('[data-views-save-new]')).not.toBeNull();
    });

    it('is not offered on a shared view of another account without sudo', async () => {
      await render({ activeViewId: 't', params: modifiedParams });
      await openMenu();

      expect(q('[data-views-save-changes]')).toBeNull();
    });

    it('the owner updates the view with the current state through the filled dialog', async () => {
      const layout: ColumnLayout = {
        columnPinning: { left: [], right: [] },
        columnVisibility: { status: false },
        columnOrder: ['name', 'status', 'createdAt'],
      };
      const { store, workingState } = await render({
        activeViewId: 'a',
        params: modifiedParams,
        layout,
      });
      await openMenu();
      await click('[data-views-save-changes]');
      expect((q('[data-views-name]') as HTMLInputElement).value).toBe('A');

      await click('[data-views-submit]');

      expect(store.update).toHaveBeenCalledWith({
        id: 'a',
        name: 'A',
        state: buildViewState(modifiedParams, layout),
      });
      expect(workingState.reloadViews).toHaveBeenCalledTimes(1);
      expect(workingState.markActive).not.toHaveBeenCalled();
      expect(q('[data-views-dialog]')).toBeNull();
    });

    it('renames the view while saving the changes', async () => {
      const { store } = await render({ activeViewId: 'a', params: modifiedParams });
      await openMenu();
      await click('[data-views-save-changes]');

      await typeName('Renamed');
      await click('[data-views-submit]');

      expect(store.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'a', name: 'Renamed' }),
      );
    });

    it('lets the owner with the share permission change sharing', async () => {
      const { store } = await render({
        activeViewId: 'a',
        params: modifiedParams,
        permissions: ['tools.tableView.share'],
        tenants: [{ id: 'tenant-1', name: 'Tenant one' }],
      });
      await openMenu();
      await click('[data-views-save-changes]');
      expect(q('[data-views-share]')).not.toBeNull();

      control('shareControl').setValue(true);
      await click('[data-views-submit]');

      expect(store.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'a', isShared: true, tenantId: 'tenant-1' }),
      );
    });

    it('lets a sudo update a shared view of another account, with no share fields', async () => {
      const { store } = await render({
        activeViewId: 't',
        params: modifiedParams,
        permissions: ['iam.sudo', 'tools.tableView.share'],
        tenants: [{ id: 'tenant-1', name: 'Tenant one' }],
      });
      await openMenu();
      await click('[data-views-save-changes]');

      expect(q('[data-views-share]')).toBeNull();
      expect(q('[data-views-tenant]')).toBeNull();
      expect(q('[data-views-summary-line]')).not.toBeNull();
      await click('[data-views-submit]');

      const input = store.update.mock.calls[0][0] as object;
      expect(Object.keys(input).sort()).toEqual(['id', 'name', 'state']);
    });
  });

  describe('edit and delete actions', () => {
    it('are shown for the owner', async () => {
      await render();
      await openMenu();

      expect(q('[data-view-edit=a]')).not.toBeNull();
      expect(q('[data-view-delete=a]')).not.toBeNull();
    });

    it('are hidden for a shared view of another account without sudo', async () => {
      await render();
      await openMenu();

      expect(q('[data-view-edit=t]')).toBeNull();
      expect(q('[data-view-delete=t]')).toBeNull();
    });

    it('are shown to a sudo for a shared view of another account', async () => {
      await render({ permissions: ['iam.sudo'] });
      await openMenu();

      expect(q('[data-view-edit=t]')).not.toBeNull();
      expect(q('[data-view-delete=t]')).not.toBeNull();
    });

    it('are never offered on «Vista predeterminada»', async () => {
      await render({ permissions: ['iam.sudo'] });
      await openMenu();

      expect(q('[data-view-edit=default]')).toBeNull();
      expect(q('[data-view-delete=default]')).toBeNull();
    });

    it('edit opens the dialog over the stored state of that view', async () => {
      const { store } = await render({ params: { sort: 'name' } });
      await openMenu();

      await click('[data-view-edit=b]');
      expect((q('[data-views-name]') as HTMLInputElement).value).toBe('B');
      expect(text('[data-views-summary-line]')).toContain('sorted by Created at');
      await typeName('B2');
      await click('[data-views-submit]');

      expect(store.update).toHaveBeenCalledWith({ id: 'b', name: 'B2', state: VIEW_B.state });
    });
  });

  describe('deleting', () => {
    it('asks for confirmation and deletes a personal view only after confirming', async () => {
      const { store, workingState } = await render();
      await openMenu();

      await click('[data-view-delete=b]');
      expect(body().textContent).toContain('Delete the view "B"?');
      expect(q('[data-views-delete-shared-warning]')).toBeNull();
      expect(store.delete).not.toHaveBeenCalled();

      await click('[data-views-delete-confirm]');

      expect(store.delete).toHaveBeenCalledWith('b');
      expect(workingState.reloadViews).toHaveBeenCalledTimes(1);
      expect(workingState.markActive).not.toHaveBeenCalled();
    });

    it('warns that other users will stop seeing a shared view', async () => {
      const { store } = await render({ permissions: ['iam.sudo'] });
      await openMenu();

      await click('[data-view-delete=t]');

      expect(text('[data-views-delete-shared-warning]')).toBe('Other users will stop seeing it.');
      expect(store.delete).not.toHaveBeenCalled();
    });

    it('cancel deletes nothing', async () => {
      const { store } = await render();
      await openMenu();
      await click('[data-view-delete=b]');

      const cancel = body().querySelector<HTMLElement>('button[hlmAlertDialogCancel]');
      cancel?.click();
      await flush();

      expect(store.delete).not.toHaveBeenCalled();
    });

    it('deleting the active view makes «Vista predeterminada» active and keeps the list state', async () => {
      const { store, workingState, toggle } = await render({ activeViewId: 'a' });
      await openMenu();
      await click('[data-view-delete=a]');

      await click('[data-views-delete-confirm]');

      expect(store.delete).toHaveBeenCalledWith('a');
      expect(workingState.markActive).toHaveBeenCalledWith(null);
      expect(workingState.applyView).not.toHaveBeenCalled();
      expect(toggle.reset).not.toHaveBeenCalled();
      expect(workingState.reloadViews).toHaveBeenCalledTimes(1);
    });
  });
});
