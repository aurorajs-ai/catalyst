import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HlmComboboxInput } from '@spartan-ng/helm/combobox';
import type { Option } from '../types';
import { AsyncSearchSelect } from './async-search-select.component';

describe('AsyncSearchSelect', () => {
  let fixture: ComponentFixture<AsyncSearchSelect>;
  let component: AsyncSearchSelect;
  let componentRef: ComponentRef<AsyncSearchSelect>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AsyncSearchSelect],
    });

    fixture = TestBed.createComponent(AsyncSearchSelect);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  describe('selectedOption computed', () => {
    it('should be null when value is null', () => {
      componentRef.setInput('value', null);
      componentRef.setInput('options', []);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOption()).toBeNull();
    });

    it('should resolve the matching option from value + options', () => {
      const options: Option[] = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ];
      componentRef.setInput('value', 'b');
      componentRef.setInput('options', options);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOption()).toEqual(options[1]);
    });

    it('should be null when value has no matching option', () => {
      componentRef.setInput('value', 'missing');
      componentRef.setInput('options', [{ value: 'a', label: 'A' }]);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      expect((component as any).selectedOption()).toBeNull();
    });
  });

  describe('value model', () => {
    it('should set the option value when a selection happens', () => {
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onComboboxValueChange({ value: 'x', label: 'X' });

      expect(component.value()).toBe('x');
    });

    it('should set null when selection is cleared', () => {
      componentRef.setInput('value', 'x');
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onComboboxValueChange(null);

      expect(component.value()).toBeNull();
    });
  });

  describe('showClear input', () => {
    const comboboxInput = () =>
      fixture.debugElement.query(By.directive(HlmComboboxInput))
        .componentInstance as HlmComboboxInput;

    it('should not offer the clear button by default', () => {
      fixture.detectChanges();
      expect(comboboxInput().showClear()).toBe(false);
    });

    it('should forward showClear to the combobox input so a nullable field can be emptied', () => {
      componentRef.setInput('showClear', true);
      fixture.detectChanges();
      expect(comboboxInput().showClear()).toBe(true);
    });

    it('should emit null through selected and valueChange when the combobox clears', () => {
      componentRef.setInput('value', 'x');
      fixture.detectChanges();
      const picked: (string | null)[] = [];
      component.selected.subscribe((v) => picked.push(v));

      fixture.debugElement.query(By.css('hlm-combobox')).triggerEventHandler('valueChange', null);

      expect(component.value()).toBeNull();
      expect(picked).toEqual([null]);
    });
  });

  describe('touch output', () => {
    it('should emit touch when the combobox closes', () => {
      fixture.detectChanges();
      let emittedCount = 0;
      component.touch.subscribe(() => emittedCount++);
      // Trigger the template binding (closed)="touch.emit()"; this FAILS if the
      // binding is removed (no listener → handler never runs).
      fixture.debugElement.query(By.css('hlm-combobox')).triggerEventHandler('closed');
      expect(emittedCount).toBe(1);
    });
  });

  describe('searchChange output', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should debounce search input before emitting', () => {
      componentRef.setInput('debounce', 300);
      fixture.detectChanges();

      const emitted: string[] = [];
      component.searchChange.subscribe((v) => emitted.push(v));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      const onSearch = (component as any).onComboboxSearchChange.bind(component);

      onSearch('a');
      onSearch('ac');
      onSearch('acm');
      expect(emitted).toEqual([]); // nothing emitted yet (still within debounce window)

      vi.advanceTimersByTime(300);
      expect(emitted).toEqual(['acm']); // only the last value after debounce
    });

    it('should suppress duplicate consecutive values', () => {
      componentRef.setInput('debounce', 100);
      fixture.detectChanges();

      const emitted: string[] = [];
      component.searchChange.subscribe((v) => emitted.push(v));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      const onSearch = (component as any).onComboboxSearchChange.bind(component);

      onSearch('same');
      vi.advanceTimersByTime(100);
      onSearch('same');
      vi.advanceTimersByTime(100);

      expect(emitted).toEqual(['same']);
    });
  });

  describe('selected output', () => {
    // jsdom lacks scrollIntoView, which the combobox calls on the activated item.
    beforeAll(() => {
      Element.prototype.scrollIntoView ??= () => undefined;
      // The load-more sentinel inside the popover is observed with it.
      globalThis.IntersectionObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      } as unknown as typeof IntersectionObserver;
      globalThis.ResizeObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    });

    const open = async () => {
      componentRef.setInput('options', [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]);
      componentRef.setInput('value', 'b');
      fixture.detectChanges();
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.click();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
    };

    const pick = async (label: string) => {
      const items = Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));
      items.find((item) => item.textContent?.trim() === label)?.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };

    it('should emit when the user picks the option that is already selected', async () => {
      const picked: (string | null)[] = [];
      component.selected.subscribe((value) => picked.push(value));
      await open();

      await pick('B');

      expect(picked).toEqual(['b']);
      expect(component.value()).toBe('b');
    });

    it('should emit when the user picks a different option', async () => {
      const picked: (string | null)[] = [];
      component.selected.subscribe((value) => picked.push(value));
      await open();

      await pick('A');

      expect(picked).toEqual(['a']);
      expect(component.value()).toBe('a');
    });

    const setOptions = async (options: Option[]) => {
      componentRef.setInput('options', options);
      fixture.detectChanges();
      await fixture.whenStable();
    };

    const inputText = () =>
      (fixture.nativeElement.querySelector('input') as HTMLInputElement).value;

    it('should keep an option that only a search returned once the host reloads other options', async () => {
      await open();
      // The host answers a search with an option that is not on its first page.
      await setOptions([{ value: 'c', label: 'C' }]);
      await pick('C');

      // The host reloads its first page (search cleared): 'c' is not in it.
      await setOptions([
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]);

      expect(component.value()).toBe('c');
      expect(inputText()).toBe('C');
    });

    it('should keep the label of a picked option when a later search replaces the options', async () => {
      await open();
      await pick('A');

      await setOptions([{ value: 'z', label: 'Z' }]);

      expect(component.value()).toBe('a');
      expect(inputText()).toBe('A');
    });
  });
});
