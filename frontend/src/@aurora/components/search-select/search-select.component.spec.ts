import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HlmComboboxInput } from '@spartan-ng/helm/combobox';
import type { Option } from '../types';
import { SearchSelect } from './search-select.component';

describe('SearchSelect', () => {
  let fixture: ComponentFixture<SearchSelect>;
  let component: SearchSelect;
  let componentRef: ComponentRef<SearchSelect>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchSelect],
    });

    fixture = TestBed.createComponent(SearchSelect);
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
    it('should set the model to the option value when a selection happens', () => {
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onValueChange({ value: 'x', label: 'X' });

      expect(component.value()).toBe('x');
    });

    it('should set the model to null when selection is cleared', () => {
      componentRef.setInput('value', 'x');
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onValueChange(null);

      expect(component.value()).toBeNull();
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
  });
});
