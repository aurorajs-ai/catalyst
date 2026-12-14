import '@angular/compiler';
import { Component, type ComponentRef, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridPickDialog } from '../grid-pick-dialog/grid-pick-dialog.component';
import { GridSelectElement } from './grid-select-element.component';

interface Permission {
  id: string;
  code: string;
  name: string;
}

const PAGE_1: Permission[] = [
  { id: 'p1', code: 'AB', name: 'Foo' },
  { id: 'p2', code: 'CD', name: 'Bar' },
];
const PAGE_2: Permission[] = [{ id: 'p3', code: 'EF', name: 'Baz' }];

const COLUMNS: DataTableColumnDef<Permission>[] = [
  { id: 'code', header: 'Code', accessorKey: 'code' },
  { id: 'name', header: 'Name', accessorKey: 'name' },
];

const page = (rows: Permission[]): DataTableData<Permission> => ({
  count: rows.length,
  total: 3,
  rows,
});

const displayWith = (p: Permission): string => `${p.code} - ${p.name}`;

const transloco = () =>
  TranslocoTestingModule.forRoot({
    langs: { en: { Clear: 'Clear', Of: 'Of', RowsSelected: 'RowsSelected' } },
    translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
    preloadLangs: true,
  });

const TRIGGER = 'button[data-slot="grid-select-trigger"]';
const CLEAR = 'button[data-slot="grid-select-clear"]';

describe('GridSelectElement', () => {
  let fixture: ComponentFixture<GridSelectElement<Permission>>;
  let component: GridSelectElement<Permission>;
  let componentRef: ComponentRef<GridSelectElement<Permission>>;
  let emitted: ServerTableState[];

  const trigger = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector(TRIGGER) as HTMLButtonElement;
  const clearButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector(CLEAR);
  const dialog = (): GridPickDialog<Permission> | undefined =>
    fixture.debugElement.query(By.directive(GridPickDialog))?.componentInstance;
  const openDialog = (): void => {
    trigger().click();
    fixture.detectChanges();
    fixture.detectChanges();
  };
  const labelText = (): string => (trigger().textContent ?? '').trim();

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [GridSelectElement, transloco()] });
    fixture = TestBed.createComponent<GridSelectElement<Permission>>(GridSelectElement);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('columns', COLUMNS);
    componentRef.setInput('data', page(PAGE_1));
    componentRef.setInput('displayWith', displayWith);
    componentRef.setInput('placeholder', 'Pick one...');
    emitted = [];
    component.stateChange.subscribe((s) => emitted.push(s));
    fixture.detectChanges();
  });

  describe('first page request', () => {
    it('emits stateChange for page 0 with an empty search and no filter when the dialog opens', () => {
      openDialog();

      expect(emitted).toEqual([
        { sorting: [], pagination: { pageIndex: 0, pageSize: 10 }, filter: null, search: '' },
      ]);
    });

    it('emits nothing while the dialog is closed', () => {
      fixture.detectChanges();

      expect(emitted).toEqual([]);
      expect(dialog()).toBeUndefined();
    });

    it('opens again from page 0 after a close', () => {
      openDialog();
      dialog()?.closed.emit();
      fixture.detectChanges();
      emitted.length = 0;

      openDialog();

      expect(emitted).toHaveLength(1);
      expect(emitted[0].pagination.pageIndex).toBe(0);
    });
  });

  describe('stale rows on reopen', () => {
    it('hands the dialog no rows and loading true until the host delivers a new page', () => {
      openDialog();

      expect(dialog()?.data().rows).toEqual([]);
      expect(dialog()?.loading()).toBe(true);

      componentRef.setInput('data', page(PAGE_2));
      fixture.detectChanges();

      expect(dialog()?.data().rows).toEqual(PAGE_2);
      expect(dialog()?.loading()).toBe(false);
    });

    it('follows the host loading flag once the new page arrived', () => {
      openDialog();
      componentRef.setInput('data', page(PAGE_2));
      componentRef.setInput('loading', true);
      fixture.detectChanges();

      expect(dialog()?.loading()).toBe(true);
    });

    it('hides the previous page again on the next open', () => {
      openDialog();
      componentRef.setInput('data', page(PAGE_2));
      fixture.detectChanges();
      dialog()?.closed.emit();
      fixture.detectChanges();

      openDialog();

      expect(dialog()?.data().rows).toEqual([]);
      expect(dialog()?.loading()).toBe(true);
    });
  });

  describe('trigger ARIA', () => {
    it('declares a dialog popup and mirrors the open state in aria-expanded', () => {
      expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');

      openDialog();

      expect(trigger().getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('stateChange forwarding', () => {
    beforeEach(() => {
      openDialog();
      emitted.length = 0;
    });

    it('re-emits a page change of the dialog', () => {
      // biome-ignore lint/suspicious/noExplicitAny: read the protected table binding
      (dialog() as any).binding.table.setPageIndex(1);

      expect(emitted).toHaveLength(1);
      expect(emitted[0].pagination.pageIndex).toBe(1);
    });

    it('re-emits a sort change of the dialog', () => {
      // biome-ignore lint/suspicious/noExplicitAny: read the protected table binding
      (dialog() as any).binding.table.setSorting([{ id: 'name', desc: true }]);

      expect(emitted).toHaveLength(1);
      expect(emitted[0].sorting).toEqual([{ id: 'name', desc: true }]);
    });

    it('re-emits a search of the dialog once it settles', async () => {
      // biome-ignore lint/suspicious/noExplicitAny: invoke the protected search handler
      (dialog() as any).onSearchEmit('foo');
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 400));
      fixture.detectChanges();

      expect(emitted.at(-1)?.search).toBe('foo');
      expect(emitted.at(-1)?.pagination.pageIndex).toBe(0);
    });
  });

  describe('picking a row', () => {
    it('sets value, emits valueChange and closes the dialog', () => {
      const changes: (string | null)[] = [];
      component.value.subscribe((v) => changes.push(v));
      openDialog();
      componentRef.setInput('data', page(PAGE_1));
      fixture.detectChanges();

      const rows = Array.from(document.body.querySelectorAll('tbody tr')) as HTMLElement[];
      rows[1].click();
      fixture.detectChanges();

      expect(component.value()).toBe('p2');
      expect(changes).toEqual(['p2']);
      expect(dialog()).toBeUndefined();
    });
  });

  describe('trigger label', () => {
    it('comes from selected when data is empty', () => {
      componentRef.setInput('data', page([]));
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      componentRef.setInput('value', 'p1');
      fixture.detectChanges();

      expect(labelText()).toBe('AB - Foo');
    });

    it('shows the placeholder when value is null', () => {
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      fixture.detectChanges();

      expect(labelText()).toBe('Pick one...');
    });

    it('survives a data swap after a pick', () => {
      openDialog();
      componentRef.setInput('data', page(PAGE_1));
      fixture.detectChanges();
      const rows = Array.from(document.body.querySelectorAll('tbody tr')) as HTMLElement[];
      rows[1].click();
      fixture.detectChanges();

      componentRef.setInput('data', page(PAGE_2));
      fixture.detectChanges();

      expect(labelText()).toBe('CD - Bar');
    });

    it('shows the placeholder when the id resolves from neither the pick nor selected', () => {
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      componentRef.setInput('value', 'p9');
      fixture.detectChanges();

      expect(labelText()).toBe('Pick one...');
    });
  });

  describe('disabled state', () => {
    it('disables the trigger and cannot open the dialog', () => {
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      expect(trigger().disabled).toBe(true);
      trigger().click();
      fixture.detectChanges();
      expect(dialog()).toBeUndefined();
      expect(emitted).toEqual([]);
    });

    it('leaves the trigger enabled by default', () => {
      expect(trigger().disabled).toBe(false);
    });
  });

  describe('template', () => {
    it('renders no table of its own while closed', () => {
      expect(fixture.nativeElement.querySelector('table')).toBeNull();
    });
  });

  describe('showClear', () => {
    it('clears the value, emits valueChange(null), shows the placeholder and keeps the dialog closed', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      componentRef.setInput('value', 'p1');
      fixture.detectChanges();
      const changes: (string | null)[] = [];
      component.value.subscribe((v) => changes.push(v));

      expect(clearButton()).not.toBeNull();
      expect(clearButton()?.getAttribute('aria-label')).toBe('Clear');
      clearButton()?.click();
      fixture.detectChanges();

      expect(component.value()).toBeNull();
      expect(changes).toEqual([null]);
      expect(labelText()).toBe('Pick one...');
      expect(dialog()).toBeUndefined();
      expect(emitted).toEqual([]);
    });

    it('replaces the chevron with the clear button, as the Spartan combobox does', () => {
      const chevron = (): Element | null =>
        fixture.nativeElement.querySelector('ng-icon[name="lucideChevronDown"]');
      componentRef.setInput('showClear', true);
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      componentRef.setInput('value', 'p1');
      fixture.detectChanges();

      expect(clearButton()).not.toBeNull();
      expect(chevron()).toBeNull();

      clearButton()?.click();
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
      expect(chevron()).not.toBeNull();
    });

    it('keeps the field lightened while the pointer is on the clear button', () => {
      // The clear button sits outside the trigger, so only a hover on the whole component keeps
      // the Spartan select lightening when the pointer moves onto it.
      const trigger: HTMLElement = fixture.nativeElement.querySelector(
        'button[data-slot="grid-select-trigger"]',
      );

      expect(fixture.nativeElement.classList).toContain('group/grid-select');
      expect(trigger.className.split(/\s+/)).toEqual(
        expect.arrayContaining([
          'not-disabled:group-hover/grid-select:bg-muted',
          'dark:not-disabled:group-hover/grid-select:bg-input/50',
        ]),
      );
    });

    it('keeps the trigger box unchanged when the clear button comes and goes', () => {
      // hlmBtn animates every property (transition-all): any styling hook that changes with the
      // clear button animates the trigger, so the swap must not touch the trigger at all.
      const triggerAttributes = (): string[] => {
        const trigger: HTMLElement = fixture.nativeElement.querySelector(
          'button[data-slot="grid-select-trigger"]',
        );
        return trigger.getAttributeNames().map((name) => `${name}=${trigger.getAttribute(name)}`);
      };
      componentRef.setInput('showClear', true);
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      componentRef.setInput('value', 'p1');
      fixture.detectChanges();
      const clearable = triggerAttributes();

      clearButton()?.click();
      fixture.detectChanges();

      expect(triggerAttributes()).toEqual(clearable);
    });

    it('renders no clear button without showClear', () => {
      componentRef.setInput('value', 'p1');
      componentRef.setInput('selected', { id: 'p1', code: 'AB', name: 'Foo' });
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });

    it('renders no clear button when value is null', () => {
      componentRef.setInput('showClear', true);
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });

    it('renders no clear button while disabled', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'p1');
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });
  });

  describe('hlmFieldLabel wiring (BrnLabelable registration)', () => {
    // No literal `for` on the label on purpose: a static `for` is never overridden by `BrnLabel`,
    // so it would make the test pass without the registration. Without `BrnLabelable`
    // registration the `for` attribute is absent altogether.
    @Component({
      selector: 'au-grid-select-element-field-test-host',
      imports: [HlmFieldImports, GridSelectElement],
      template: `
        <div hlmField>
          <label hlmFieldLabel>Permission</label>
          <au-grid-select-element
            [inputId]="'permission-select-trigger'"
            [columns]="columns()"
            [data]="data()"
          />
        </div>
      `,
    })
    class FieldTestHost {
      readonly columns = signal<DataTableColumnDef<Permission>[]>(COLUMNS);
      readonly data = signal<DataTableData<Permission>>(page(PAGE_1));
    }

    it('resolves the for attribute from the trigger button id via BrnField.labelableId', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [FieldTestHost, transloco()] });
      const hostFixture = TestBed.createComponent(FieldTestHost);
      hostFixture.detectChanges();

      const label = hostFixture.nativeElement.querySelector('label') as HTMLLabelElement | null;
      const triggerButton = hostFixture.nativeElement.querySelector(
        TRIGGER,
      ) as HTMLButtonElement | null;

      expect(label).not.toBeNull();
      expect(triggerButton?.id).toBe('permission-select-trigger');
      expect(label?.getAttribute('for')).toBe(triggerButton?.id);
    });

    // `inputId` omitted: `labelableId` publishes `triggerId()`, which falls back to a generated id.
    @Component({
      selector: 'au-grid-select-element-field-test-host-no-input-id',
      imports: [HlmFieldImports, GridSelectElement],
      template: `
        <div hlmField>
          <label hlmFieldLabel>Permission</label>
          <au-grid-select-element
            [columns]="columns()"
            [data]="data()"
          />
        </div>
      `,
    })
    class FieldTestHostNoInputId {
      readonly columns = signal<DataTableColumnDef<Permission>[]>(COLUMNS);
      readonly data = signal<DataTableData<Permission>>(page(PAGE_1));
    }

    it('resolves the for attribute from the generated fallback trigger id when inputId is omitted', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [FieldTestHostNoInputId, transloco()] });
      const hostFixture = TestBed.createComponent(FieldTestHostNoInputId);
      hostFixture.detectChanges();

      const label = hostFixture.nativeElement.querySelector('label') as HTMLLabelElement | null;
      const triggerButton = hostFixture.nativeElement.querySelector(
        TRIGGER,
      ) as HTMLButtonElement | null;

      expect(triggerButton?.id).toMatch(/^aurora-grid-select-trigger-\d+$/);
      expect(label?.getAttribute('for')).toBe(triggerButton?.id);
    });
  });
});
