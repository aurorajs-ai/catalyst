import '@angular/compiler';
import { Component, ComponentRef, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import type { DataTableColumnDef } from '../data-table/types';
import { GridSelectElement } from './grid-select-element.component';

interface Client {
  id: string;
  name: string;
  email: string;
}

const CLIENTS: Client[] = [
  { id: 'c1', name: 'Acme', email: 'hello@acme.com' },
  { id: 'c2', name: 'Globex', email: 'info@globex.com' },
  { id: 'c3', name: 'Initech', email: 'contact@initech.com' },
];

const COLUMNS: DataTableColumnDef<Client>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'email', header: 'Email', accessorKey: 'email' },
];

describe('GridSelectElement', () => {
  let fixture: ComponentFixture<GridSelectElement<Client>>;
  let component: GridSelectElement<Client>;
  let componentRef: ComponentRef<GridSelectElement<Client>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GridSelectElement],
    });

    fixture = TestBed.createComponent<GridSelectElement<Client>>(GridSelectElement);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('columns', COLUMNS);
  });

  describe('selectedEntity computed', () => {
    it('should be null when value is null', () => {
      componentRef.setInput('value', null);
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedEntity()).toBeNull();
    });

    it('should resolve the matching entity from value + options', () => {
      componentRef.setInput('value', 'c2');
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedEntity()).toEqual(CLIENTS[1]);
    });

    it('should be null when value is not in options', () => {
      componentRef.setInput('value', 'missing');
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedEntity()).toBeNull();
    });
  });

  describe('triggerLabel computed', () => {
    it('should show placeholder when nothing is selected', () => {
      componentRef.setInput('value', null);
      componentRef.setInput('options', CLIENTS);
      componentRef.setInput('placeholder', 'Pick one...');
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).triggerLabel()).toBe('Pick one...');
    });

    it('should use displayWith to label the selected entity', () => {
      componentRef.setInput('value', 'c1');
      componentRef.setInput('options', CLIENTS);
      componentRef.setInput('displayWith', (client: Client) => `${client.name} <${client.email}>`);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).triggerLabel()).toBe('Acme <hello@acme.com>');
    });

    it('should fall back to placeholder when selected id does not resolve', () => {
      componentRef.setInput('value', 'nonexistent');
      componentRef.setInput('options', CLIENTS);
      componentRef.setInput('placeholder', 'Pick one...');
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).triggerLabel()).toBe('Pick one...');
    });
  });

  describe('value model via onRowSelect', () => {
    beforeEach(() => {
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();
    });

    it('should set the row id and close the dialog', () => {
      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onRowSelect(CLIENTS[1], { close: closeSpy });

      expect(component.value()).toBe('c2');
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('searchChange output via onSearchChange', () => {
    it('should propagate the search string to the host', () => {
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();

      const emitted: string[] = [];
      component.searchChange.subscribe((v) => emitted.push(v));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onSearchChange('acme');
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onSearchChange('globex');

      expect(emitted).toEqual(['acme', 'globex']);
    });
  });

  describe('disabled state', () => {
    it('should mark the trigger button as disabled when disabled is true', () => {
      componentRef.setInput('options', CLIENTS);
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const triggerButton = fixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;
      expect(triggerButton).not.toBeNull();
      expect(triggerButton?.disabled).toBe(true);
    });

    it('should leave the trigger button enabled by default', () => {
      componentRef.setInput('options', CLIENTS);
      fixture.detectChanges();

      const triggerButton = fixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;
      expect(triggerButton).not.toBeNull();
      expect(triggerButton?.disabled).toBe(false);
    });
  });

  describe('hlmFieldLabel wiring (BrnLabelable registration)', () => {
    // No literal `for="..."` is authored on the label here on purpose: a static `for` attribute
    // is never overridden by `BrnLabel`'s host binding (Angular only compiles the reactive
    // `[attr.for]="_for()"` write when the template does NOT already set a static `for` on that
    // element), so a literal would make this test pass regardless of registration — verified
    // empirically by temporarily authoring a mismatched literal both with and without the fix
    // below: it always won. This test instead exercises the actual mechanism `<hlm-field>` is
    // designed around: `BrnLabel` computes `_for() = this.for() || this._brnField?.labelableId()`
    // and, with no static `for`, resolves the `for` attribute ENTIRELY from the ancestor
    // `BrnField`'s registered `BrnLabelable` — which only exists if the control inside registers
    // itself. Without that registration, `for` is absent altogether.
    @Component({
      selector: 'au-grid-select-element-field-test-host',
      imports: [HlmFieldImports, GridSelectElement],
      template: `
        <div hlmField>
          <label hlmFieldLabel>Client</label>
          <aurora-grid-select-element
            [inputId]="'client-select-trigger'"
            [columns]="columns()"
            [options]="options()"
          />
        </div>
      `,
    })
    class FieldTestHost {
      readonly columns = signal<DataTableColumnDef<Client>[]>(COLUMNS);
      readonly options = signal<Client[]>(CLIENTS);
    }

    it('resolves the for attribute from the trigger button id via BrnField.labelableId', () => {
      // The outer `beforeEach` already instantiated TestBed via `createComponent` for the plain
      // GridSelectElement fixture — reset before configuring a different testing module here.
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [FieldTestHost] });
      const hostFixture = TestBed.createComponent(FieldTestHost);
      hostFixture.detectChanges();

      const label = hostFixture.nativeElement.querySelector('label') as HTMLLabelElement | null;
      const triggerButton = hostFixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;

      expect(label).not.toBeNull();
      expect(triggerButton).not.toBeNull();
      expect(triggerButton?.id).toBe('client-select-trigger');
      expect(label?.getAttribute('for')).toBe('client-select-trigger');
      expect(label?.getAttribute('for')).toBe(triggerButton?.id);
    });

    // `inputId` omitted on purpose: covers the fix for finding #3 — `labelableId` used to publish
    // `inputId() || null`, so an omitted `inputId` published `null` even though the trigger button
    // always renders a real, stable id (the generated `fallbackTriggerId`). A label would then
    // resolve to no `for` at all. `labelableId` now publishes `triggerId()`, which already falls
    // back to that same generated id, so the label stays associated regardless.
    @Component({
      selector: 'au-grid-select-element-field-test-host-no-input-id',
      imports: [HlmFieldImports, GridSelectElement],
      template: `
        <div hlmField>
          <label hlmFieldLabel>Client</label>
          <aurora-grid-select-element
            [columns]="columns()"
            [options]="options()"
          />
        </div>
      `,
    })
    class FieldTestHostNoInputId {
      readonly columns = signal<DataTableColumnDef<Client>[]>(COLUMNS);
      readonly options = signal<Client[]>(CLIENTS);
    }

    it('resolves the for attribute from the generated fallback trigger id when inputId is omitted', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [FieldTestHostNoInputId] });
      const hostFixture = TestBed.createComponent(FieldTestHostNoInputId);
      hostFixture.detectChanges();

      const label = hostFixture.nativeElement.querySelector('label') as HTMLLabelElement | null;
      const triggerButton = hostFixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;

      expect(label).not.toBeNull();
      expect(triggerButton).not.toBeNull();
      expect(triggerButton?.id).toBeTruthy();
      expect(triggerButton?.id).toMatch(/^aurora-grid-select-trigger-\d+$/);
      expect(label?.getAttribute('for')).toBe(triggerButton?.id);
    });
  });
});
