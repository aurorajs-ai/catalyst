import '@angular/compiler';
import type { ComponentRef } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { Option } from '../types';
import { Select } from './select.component';

const OPTIONS: Option[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

const transloco = () =>
  TranslocoTestingModule.forRoot({
    langs: { en: { Clear: 'Clear' } },
    translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
    preloadLangs: true,
  });

const CLEAR = 'button[data-slot="select-clear"]';

describe('Select', () => {
  let fixture: ComponentFixture<Select>;
  let component: Select;
  let componentRef: ComponentRef<Select>;

  const clearButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector(CLEAR);
  const triggerButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('button[data-slot="select-trigger"]');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Select, transloco()] });
    fixture = TestBed.createComponent(Select);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('options', OPTIONS);
  });

  describe('showClear', () => {
    it('shows an accessible clear button when showClear is set and a value is selected', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      fixture.detectChanges();

      expect(clearButton()).not.toBeNull();
      expect(clearButton()?.getAttribute('aria-label')).toBe('Clear');
    });

    it('sets the value to null when the clear button is clicked', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      fixture.detectChanges();
      const changes: (string | null)[] = [];
      component.value.subscribe((v) => changes.push(v));

      clearButton()?.click();
      fixture.detectChanges();

      expect(component.value()).toBeNull();
      expect(changes).toEqual([null]);
      expect(clearButton()).toBeNull();
    });

    it('renders no clear button without showClear', () => {
      componentRef.setInput('value', 'a');
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });

    it('renders no clear button when the value is null', () => {
      componentRef.setInput('showClear', true);
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });

    it('renders no clear button while disabled', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      expect(clearButton()).toBeNull();
    });

    it('hides the trigger chevron through a wrapper attribute while the clear button shows', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      fixture.detectChanges();
      const classes = triggerButton().className.split(/\s+/);

      expect(fixture.nativeElement.getAttribute('data-clearable')).toBe('true');
      expect(fixture.nativeElement.classList).toContain('group/au-select');
      expect(classes).toContain('group-data-[clearable=true]/au-select:[&>ng-icon]:invisible');

      clearButton()?.click();
      fixture.detectChanges();

      expect(fixture.nativeElement.getAttribute('data-clearable')).toBe('false');
    });

    it('keeps the dark-mode hover while the pointer is on the clear button, and adds no light hover', () => {
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      fixture.detectChanges();
      const classes = triggerButton().className.split(/\s+/);

      expect(classes).toContain(
        'dark:group-data-[clearable=true]/au-select:group-hover/au-select:bg-input/50',
      );
      expect(classes).not.toContain(
        'group-data-[clearable=true]/au-select:group-hover/au-select:bg-muted',
      );
    });

    it('returns focus to the trigger after clearing, since the focused button is destroyed', () => {
      fixture.nativeElement.ownerDocument.body.appendChild(fixture.nativeElement);
      componentRef.setInput('showClear', true);
      componentRef.setInput('value', 'a');
      fixture.detectChanges();
      clearButton()?.focus();
      expect(document.activeElement).toBe(clearButton());

      clearButton()?.click();
      fixture.detectChanges();

      expect(document.activeElement).toBe(triggerButton());
    });
  });

  describe('trigger', () => {
    it('uses inputId as the trigger id so a label can point at it', () => {
      componentRef.setInput('inputId', 'clientId');
      fixture.detectChanges();

      expect(triggerButton().id).toBe('clientId');
    });

    it('shows the label of the selected option, or the placeholder when the value is null', async () => {
      componentRef.setInput('placeholder', 'Pick one');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(triggerButton().textContent).toContain('Pick one');

      componentRef.setInput('value', 'b');
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(triggerButton().textContent).toContain('Beta');
    });
  });
});
