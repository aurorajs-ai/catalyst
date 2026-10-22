import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { Option } from '../types';
import {
  MultipleSearchSelect,
  type MultipleSearchSelectOption,
} from './multiple-search-select.component';

const A: Option = { value: 'a', label: 'A' };
const B: Option = { value: 'b', label: 'B' };
const C: Option = { value: 'c', label: 'C' };
const D: Option = { value: 'd', label: 'D' };
const E: Option = { value: 'e', label: 'E' };
const F: Option = { value: 'f', label: 'F' };

// The CDK key manager reads `keyCode`, which JSDOM only fills when it is passed explicitly.
const KEY_CODES: Record<string, number> = { Enter: 13, ArrowDown: 40 };

describe('MultipleSearchSelect', () => {
  let fixture: ComponentFixture<MultipleSearchSelect>;
  let component: MultipleSearchSelect;
  let componentRef: ComponentRef<MultipleSearchSelect>;

  // JSDOM lacks these; the popover, the command and the overlay use them on open.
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
    TestBed.configureTestingModule({
      imports: [
        MultipleSearchSelect,
        TranslocoTestingModule.forRoot({
          langs: { en: { SelectedOptions: 'Selected options', ClearSearch: 'Clear search' } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });

    fixture = TestBed.createComponent(MultipleSearchSelect);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  const flush = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const trigger = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const triggerText = () => trigger().textContent?.trim();

  const open = async () => {
    trigger().click();
    await flush();
  };

  const closePanel = async () => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush();
  };

  const texts = (root: ParentNode, selector: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).map((el) => el.textContent?.trim());

  const groups = () =>
    Array.from(document.body.querySelectorAll<HTMLElement>('[data-slot=command-group]'));
  const groupLabel = (group: HTMLElement) =>
    group.querySelector('[data-slot=command-group-label]')?.textContent?.trim();
  const selectedGroup = () => groups().find((g) => groupLabel(g) === 'Selected options');
  const selectedGroupLabels = () => {
    const group = selectedGroup();
    return group ? texts(group, '[role="option"]') : [];
  };
  const mainOptionTexts = () =>
    texts(document.body, '[role="option"]').filter((t) => !selectedGroupLabels().includes(t));
  const allOptionElements = () =>
    Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));

  const pick = async (label: string, within: ParentNode = document.body) => {
    const item = Array.from(within.querySelectorAll<HTMLElement>('[role="option"]')).find(
      (el) => el.textContent?.trim() === label,
    );
    expect(item, `row "${label}" must exist`).toBeTruthy();
    item?.click();
    await flush();
  };

  const type = async (text: string) => {
    const input = document.body.querySelector<HTMLInputElement>('input[brnCommandInput]');
    expect(input, 'search input must exist').toBeTruthy();
    if (!input) return;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };

  const searchInputEl = () =>
    document.body.querySelector<HTMLInputElement>('input[brnCommandInput]') as HTMLInputElement;
  const press = async (key: string) => {
    const input = document.body.querySelector<HTMLInputElement>('input[brnCommandInput]');
    expect(input, 'search input must exist').toBeTruthy();
    input?.dispatchEvent(
      new KeyboardEvent('keydown', { key, keyCode: KEY_CODES[key], bubbles: true }),
    );
    await flush();
  };

  describe('a selected value never disappears because the options changed', () => {
    it('keeps a selected id outside the options rendered in the trigger and the group', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('selected', [A]);
      componentRef.setInput('options', [B, C]);
      await flush();
      await open();

      expect(triggerText()).toBe('A');
      expect(selectedGroupLabels()).toEqual(['A']);
    });

    it('reproduces the 2026-10-21 measurement: pick a, options lose a, pick c keeps both', async () => {
      componentRef.setInput('options', [A, B, C]);
      await flush();
      await open();

      await pick('A');
      componentRef.setInput('options', [B, C]);
      await flush();

      expect(triggerText()).toBe('A');
      expect(selectedGroupLabels()).toEqual(['A']);

      await pick('C');

      expect(component.value()).toEqual(['a', 'c']);
    });

    it('unchecks only the given id and keeps an id that is not among the options', async () => {
      componentRef.setInput('value', ['a', 'c']);
      componentRef.setInput('selected', [A]);
      componentRef.setInput('options', [B, C]);
      await flush();
      await open();

      await pick('C', selectedGroup());

      expect(component.value()).toEqual(['a']);
    });
  });

  describe('labels of already-selected values', () => {
    it('uses the seeded label when the options do not contain the id', async () => {
      componentRef.setInput('value', ['t17']);
      componentRef.setInput('selected', [{ value: 't17', label: 'Tenant 17' }]);
      componentRef.setInput('options', [A]);
      await flush();
      await open();

      expect(triggerText()).toBe('Tenant 17');
      expect(selectedGroupLabels()).toEqual(['Tenant 17']);
    });

    it('remembers a label learned from the options after they change', async () => {
      componentRef.setInput('value', ['b']);
      componentRef.setInput('options', [B]);
      await flush();
      componentRef.setInput('options', [C]);
      await flush();
      await open();

      expect(triggerText()).toBe('B');
      expect(selectedGroupLabels()).toEqual(['B']);
    });

    it('renders the raw id when no label is known and keeps it in the value', async () => {
      componentRef.setInput('value', ['missing']);
      componentRef.setInput('options', [A]);
      await flush();
      await open();

      expect(triggerText()).toBe('missing');
      expect(selectedGroupLabels()).toEqual(['missing']);
      expect(component.value()).toEqual(['missing']);
    });
  });

  describe('trigger and panel layout', () => {
    it('shows the placeholder, no selected group and every option when nothing is selected', async () => {
      componentRef.setInput('placeholder', 'Pick tags');
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      expect(triggerText()).toBe('Pick tags');
      expect(selectedGroup()).toBeUndefined();
      expect(texts(document.body, '[role="option"]')).toEqual(['A', 'B']);
    });

    it('lists the selection first, then a separator, then the unselected options', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B, C]);
      await flush();
      await open();

      expect(selectedGroupLabels()).toEqual(['A']);
      expect(mainOptionTexts()).toEqual(['B', 'C']);
      const list = document.body.querySelector('[data-slot=command-list]') as HTMLElement;
      const order = Array.from(
        list.querySelectorAll<HTMLElement>('[data-slot=command-group],[data-slot=separator]'),
      ).map((el) => el.getAttribute('data-slot'));
      expect(order).toEqual(['command-group', 'separator']);
    });

    it('does not mark a group that holds rows as hidden (its rows must register with the group)', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [
        A,
        { value: 'vat21', label: 'VAT 21', group: 'VAT' },
        { value: 'irpf15', label: 'IRPF 15', group: 'Withholdings' },
      ]);
      await flush();
      await open();

      const withRows = groups().filter((g) => g.querySelector('[role="option"]'));
      expect(withRows).toHaveLength(3);
      for (const group of withRows) {
        expect(group.hasAttribute('data-hidden'), `group "${groupLabel(group)}"`).toBe(false);
      }
    });

    it('leaves the list scrolled to the top on open, so the selected group header stays visible', async () => {
      // The command scrolls the first row into view on open, which in a real browser pushes the
      // group header out. JSDOM has no layout, so the scroll is simulated: the spy moves the list.
      const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (
        this: Element,
      ) {
        const list = this.closest('[data-slot=command-list]') as HTMLElement;
        let top = 0;
        Object.defineProperty(list, 'scrollTop', {
          configurable: true,
          get: () => top,
          set: (value: number) => {
            top = value;
          },
        });
        list.scrollTop = 28;
      });
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();
      await flush();

      const list = document.body.querySelector('[data-slot=command-list]') as HTMLElement;
      expect(scrollSpy).toHaveBeenCalled();
      expect(list.scrollTop).toBe(0);
      scrollSpy.mockRestore();
    });

    it('shows no separator when the main list is empty', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A]);
      await flush();
      await open();

      expect(selectedGroupLabels()).toEqual(['A']);
      expect(document.body.querySelector('[data-slot=separator]')).toBeNull();
    });

    it('filters the main list but never the selected group', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [
        A,
        { value: 'br', label: 'Bravo' },
        { value: 'ch', label: 'Charlie' },
      ]);
      await flush();
      await open();

      await type('char');

      expect(selectedGroupLabels()).toEqual(['A']);
      expect(mainOptionTexts()).toEqual(['Charlie']);
      for (const el of allOptionElements()) {
        expect(el.hasAttribute('data-hidden'), `row "${el.textContent?.trim()}"`).toBe(false);
      }
    });

    describe('keyboard', () => {
      it('Enter after typing acts on the first match, not on a stale row', async () => {
        componentRef.setInput('value', ['a']);
        componentRef.setInput('options', [A, B, { value: 'charlie', label: 'Charlie' }]);
        await flush();
        await open();

        await type('char');
        await press('Enter');

        expect(component.value()).toEqual(['a', 'charlie']);
      });

      it('keeps a live active row after choosing one with Enter', async () => {
        componentRef.setInput('options', [A, B, C]);
        await flush();
        await open();

        await press('Enter');
        expect(component.value()).toEqual(['a']);
        const activeId = searchInputEl().getAttribute('aria-activedescendant');
        expect(
          document.getElementById(activeId ?? ''),
          'active row must be in the DOM',
        ).not.toBeNull();
        await press('Enter');

        expect(component.value()).toEqual(['a', 'b']);
      });

      it('moves the highlight to the main-list row that took the chosen row place', async () => {
        componentRef.setInput('options', [A, B, C, D, E, F]);
        await flush();
        await open();
        const list = document.body.querySelector('[data-slot=command-list]') as HTMLElement;
        let top = 0;
        Object.defineProperty(list, 'scrollTop', {
          configurable: true,
          get: () => top,
          set: (v: number) => {
            top = v;
          },
        });
        // Simulates `scrollIntoView({block: 'nearest'})` on a list showing five 10px rows.
        const scrollSpy = vi
          .spyOn(Element.prototype, 'scrollIntoView')
          .mockImplementation(function (this: Element) {
            const start = allOptionElements().indexOf(this as HTMLElement) * 10;
            if (start < top) top = start;
            else if (start + 10 > top + 50) top = start + 10 - 50;
          });

        await pick('D');

        const active = allOptionElements().find(
          (el) => el.getAttribute('data-selected') === 'true',
        );
        expect(active?.textContent?.trim()).toBe('E');
        expect(top).toBe(0);
        scrollSpy.mockRestore();
      });

      it('keeps moving through the selected group when its rows are unchecked in a row', async () => {
        componentRef.setInput('value', ['a', 'b']);
        componentRef.setInput('options', [A, B, C]);
        await flush();
        await open();

        await press('Enter');
        await press('Enter');

        expect(component.value()).toEqual([]);
      });

      it('moves the highlight to the first match on a search even when the active row survives', async () => {
        componentRef.setInput('options', [
          { value: 'ab', label: 'Abby' },
          { value: 'br', label: 'Bravo' },
        ]);
        await flush();
        await open();
        await press('ArrowDown');
        const activeLabel = () =>
          allOptionElements()
            .find((el) => el.getAttribute('data-selected') === 'true')
            ?.textContent?.trim();
        expect(activeLabel()).toBe('Bravo');

        await type('a');

        expect(activeLabel()).toBe('Abby');
      });

      it('skips a disabled row at the target position', async () => {
        componentRef.setInput('options', [A, { ...B, disabled: true }, C]);
        await flush();
        await open();

        await press('Enter');

        const active = allOptionElements().find(
          (el) => el.getAttribute('data-selected') === 'true',
        );
        expect(active?.textContent?.trim()).toBe('C');
      });

      it('does not scroll the list when a deep row is chosen', async () => {
        componentRef.setInput('options', [A, B, C, D, E, F]);
        await flush();
        await open();
        const list = document.body.querySelector('[data-slot=command-list]') as HTMLElement;
        let top = 0;
        Object.defineProperty(list, 'scrollTop', {
          configurable: true,
          get: () => top,
          set: (v: number) => {
            top = v;
          },
        });
        // Simulates the browser: scrolling a row into view lands at its position in the list.
        const scrollSpy = vi
          .spyOn(Element.prototype, 'scrollIntoView')
          .mockImplementation(function (this: Element) {
            top = allOptionElements().indexOf(this as HTMLElement) * 10;
          });

        await pick('E');
        const afterToggle = top;

        expect(afterToggle).toBeGreaterThan(0);
        expect(component.value()).toEqual(['e']);
        scrollSpy.mockRestore();
      });
    });

    it('joins the labels of the selection in value order', async () => {
      componentRef.setInput('value', ['b', 'a']);
      componentRef.setInput('options', [A, B]);
      await flush();

      expect(triggerText()).toBe('B, A');
    });

    it('carries the inputId on the trigger and disables it with `disabled`', async () => {
      componentRef.setInput('inputId', 'tagIds');
      componentRef.setInput('disabled', true);
      await flush();

      expect(trigger().id).toBe('tagIds');
      expect(trigger().disabled).toBe(true);
    });

    it('shows the empty message when the main list has no row', async () => {
      componentRef.setInput('emptyMessage', 'Nothing here');
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      await type('zzz');

      expect(document.body.textContent).toContain('Nothing here');
    });

    it('marks selected rows as checked and unselected rows as unchecked', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      const checked = Object.fromEntries(
        allOptionElements().map((el) => [el.textContent?.trim(), el.getAttribute('aria-checked')]),
      );
      expect(checked).toEqual({ A: 'true', B: 'false' });
      expect(
        document.body.querySelector('[role="listbox"]')?.hasAttribute('aria-multiselectable'),
      ).toBe(false);
    });

    it('does not select a disabled option', async () => {
      componentRef.setInput('options', [{ ...A, disabled: true }, B]);
      await flush();
      await open();

      await pick('A');

      expect(component.value()).toEqual([]);
    });

    it('emits touch once when the panel closes', async () => {
      let emittedCount = 0;
      component.touch.subscribe(() => emittedCount++);
      componentRef.setInput('options', [A]);
      await flush();
      await open();
      expect(emittedCount).toBe(0);

      await closePanel();

      expect(emittedCount).toBe(1);
    });
  });

  describe('grouped options', () => {
    const GROUPED: MultipleSearchSelectOption[] = [
      { value: 'vat21', label: 'VAT 21', group: 'VAT' },
      { value: 'irpf15', label: 'IRPF 15', group: 'Withholdings' },
      { value: 'vat10', label: 'VAT 10', group: 'VAT' },
    ];

    const sectionGroups = () => groups().filter((g) => groupLabel(g) !== 'Selected options');

    it('renders the options flat, with no group at all, when none declares a group and nothing is selected', async () => {
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      expect(texts(document.body, '[role="option"]')).toEqual(['A', 'B']);
      expect(groups()).toHaveLength(0);
    });

    it('renders the flat main list outside any section when something is selected', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      expect(sectionGroups()).toHaveLength(0);
      expect(mainOptionTexts()).toEqual(['B']);
    });

    it('renders one labelled section per group in first-appearance order', async () => {
      componentRef.setInput('options', GROUPED);
      await flush();
      await open();

      expect(sectionGroups().map(groupLabel)).toEqual(['VAT', 'Withholdings']);
      expect(sectionGroups().map((g) => texts(g, '[role="option"]'))).toEqual([
        ['VAT 21', 'VAT 10'],
        ['IRPF 15'],
      ]);
    });

    it('renders ungrouped options first, in a section without header', async () => {
      componentRef.setInput('options', [
        { value: 'vat21', label: 'VAT 21', group: 'VAT' },
        { value: 'free', label: 'Free' },
      ]);
      await flush();
      await open();

      const sections = sectionGroups();
      expect(sections.map((g) => texts(g, '[role="option"]'))).toEqual([['Free'], ['VAT 21']]);
      expect(groupLabel(sections[0])).toBeUndefined();
      expect(groupLabel(sections[1])).toBe('VAT');
    });

    it('hides a section emptied by the search, with its header', async () => {
      componentRef.setInput('options', GROUPED);
      await flush();
      await open();

      await type('IRPF');

      expect(sectionGroups().map(groupLabel)).toEqual(['Withholdings']);
      expect(mainOptionTexts()).toEqual(['IRPF 15']);
    });

    it('hides a section whose options are all selected', async () => {
      componentRef.setInput('value', ['irpf15']);
      componentRef.setInput('options', GROUPED);
      await flush();
      await open();

      expect(sectionGroups().map(groupLabel)).toEqual(['VAT']);
      expect(selectedGroupLabels()).toEqual(['IRPF 15']);
    });

    it('emits the ids of grouped options as it does without groups', async () => {
      componentRef.setInput('options', GROUPED);
      await flush();
      await open();

      await pick('IRPF 15');
      await pick('VAT 10');

      expect(component.value()).toEqual(['irpf15', 'vat10']);
    });
  });

  describe('value model', () => {
    it('emits valueChange with the new ids when a row is chosen', async () => {
      const emitted: string[][] = [];
      component.value.subscribe((v) => emitted.push(v));
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      await pick('B');

      expect(emitted).toEqual([['b']]);
    });
  });

  describe('clear search button', () => {
    const clearButton = () =>
      document.body.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]');
    const input = () => document.body.querySelector<HTMLInputElement>('input[brnCommandInput]');

    it('is absent while the search is empty and appears once there is text', async () => {
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();
      expect(clearButton()).toBeNull();

      await type('b');

      expect(clearButton()).not.toBeNull();
    });

    it('Enter on the clear button clears the search without choosing the active row', async () => {
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();
      await type('b');
      const button = clearButton() as HTMLButtonElement;
      button.focus();

      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', keyCode: KEY_CODES['Enter'], bubbles: true }),
      );
      button.click();
      await flush();

      expect(component.value()).toEqual([]);
      expect(input()?.value).toBe('');
    });

    it('empties the search, restores the list, keeps the panel open and focuses the input', async () => {
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();
      await type('b');
      expect(mainOptionTexts()).toEqual(['B']);

      clearButton()?.click();
      await flush();

      expect(input()?.value).toBe('');
      expect(mainOptionTexts()).toEqual(['A', 'B']);
      expect(clearButton()).toBeNull();
      expect(document.activeElement).toBe(input());
    });
  });
});
