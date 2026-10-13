import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { Option } from '../types';
import {
  MultipleSearchSelect,
  type MultipleSearchSelectOption,
} from './multiple-search-select.component';

describe('MultipleSearchSelect', () => {
  let fixture: ComponentFixture<MultipleSearchSelect>;
  let component: MultipleSearchSelect;
  let componentRef: ComponentRef<MultipleSearchSelect>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MultipleSearchSelect],
    });

    fixture = TestBed.createComponent(MultipleSearchSelect);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  describe('selectedOptions computed', () => {
    it('should be empty when value is []', () => {
      componentRef.setInput('value', []);
      componentRef.setInput('options', [{ value: 'a', label: 'A' }]);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOptions()).toEqual([]);
    });

    it('should resolve matching options from value + options', () => {
      const options: Option[] = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
      ];
      componentRef.setInput('value', ['a', 'c']);
      componentRef.setInput('options', options);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOptions()).toEqual([options[0], options[2]]);
    });

    it('should ignore ids without a matching option', () => {
      componentRef.setInput('value', ['a', 'missing']);
      componentRef.setInput('options', [{ value: 'a', label: 'A' }]);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOptions()).toEqual([{ value: 'a', label: 'A' }]);
    });
  });

  describe('value model', () => {
    it('should set the ids array when options are selected', () => {
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onValueChange([
        { value: 'x', label: 'X' },
        { value: 'y', label: 'Y' },
      ]);

      expect(component.value()).toEqual(['x', 'y']);
    });

    it('should set an empty array when nothing is selected', () => {
      componentRef.setInput('value', ['x']);
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onValueChange([]);

      expect(component.value()).toEqual([]);
    });
  });

  describe('touch output', () => {
    it('should emit touch when the combobox closes', () => {
      fixture.detectChanges();
      let emittedCount = 0;
      component.touch.subscribe(() => emittedCount++);
      // Trigger the template binding (closed)="touch.emit()"; this FAILS if the
      // binding is removed (no listener → handler never runs).
      fixture.debugElement.query(By.css('hlm-combobox-multiple')).triggerEventHandler('closed');
      expect(emittedCount).toBe(1);
    });
  });

  describe('open list', () => {
    // jsdom lacks scrollIntoView and ResizeObserver, which the combobox uses on open.
    beforeAll(() => {
      Element.prototype.scrollIntoView ??= () => undefined;
      globalThis.ResizeObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    });

    const open = async (options: MultipleSearchSelectOption[]) => {
      componentRef.setInput('options', options);
      fixture.detectChanges();
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.click();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
    };

    const texts = (root: ParentNode, selector: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(selector)).map((el) => el.textContent?.trim());

    const pick = async (label: string) => {
      const items = Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));
      items.find((item) => item.textContent?.trim() === label)?.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };

    const GROUPED: MultipleSearchSelectOption[] = [
      { value: 'vat21', label: 'VAT 21', group: 'VAT' },
      { value: 'irpf15', label: 'IRPF 15', group: 'Withholdings' },
      { value: 'vat10', label: 'VAT 10', group: 'VAT' },
    ];

    it('should render the options flat, with no group or label, when none declares a group', async () => {
      await open([
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]);

      expect(texts(document.body, '[role="option"]')).toEqual(['A', 'B']);
      expect(document.body.querySelectorAll('[data-slot=combobox-group]')).toHaveLength(0);
      expect(document.body.querySelectorAll('[data-slot=combobox-label]')).toHaveLength(0);
    });

    it('should render one labelled group per distinct group in first-appearance order', async () => {
      await open(GROUPED);

      const groups = Array.from(
        document.body.querySelectorAll<HTMLElement>('[data-slot=combobox-group]'),
      );
      expect(
        groups.map((g) => g.querySelector('[data-slot=combobox-label]')?.textContent?.trim()),
      ).toEqual(['VAT', 'Withholdings']);
      expect(groups.map((g) => texts(g, '[role="option"]'))).toEqual([
        ['VAT 21', 'VAT 10'],
        ['IRPF 15'],
      ]);
    });

    it('should render ungrouped options first, in a section without header', async () => {
      await open([
        { value: 'vat21', label: 'VAT 21', group: 'VAT' },
        { value: 'free', label: 'Free' },
      ]);

      const groups = Array.from(
        document.body.querySelectorAll<HTMLElement>('[data-slot=combobox-group]'),
      );
      expect(groups.map((g) => texts(g, '[role="option"]'))).toEqual([['Free'], ['VAT 21']]);
      expect(groups[0].querySelector('[data-slot=combobox-label]')).toBeNull();
      expect(groups[1].querySelector('[data-slot=combobox-label]')?.textContent?.trim()).toBe(
        'VAT',
      );
    });

    it('should emit the ids of grouped options as it does without groups', async () => {
      await open(GROUPED);

      await pick('IRPF 15');
      await pick('VAT 10');

      expect(component.value()).toEqual(['irpf15', 'vat10']);
    });
  });
});
