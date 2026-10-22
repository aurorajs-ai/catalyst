import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { Option } from '../types';
import { AsyncMultipleSearchSelect } from './async-multiple-search-select.component';

const A: Option = { value: 'a', label: 'A' };
const B: Option = { value: 'b', label: 'B' };
const C: Option = { value: 'c', label: 'C' };
const D: Option = { value: 'd', label: 'D' };
const E: Option = { value: 'e', label: 'E' };
const F: Option = { value: 'f', label: 'F' };

/** Captures the callback the component registers, so a test can fire "sentinel visible". */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  constructor(readonly callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

// The CDK key manager reads `keyCode`, which JSDOM only fills when it is passed explicitly.
const KEY_CODES: Record<string, number> = { Enter: 13, ArrowDown: 40 };

describe('AsyncMultipleSearchSelect', () => {
  let fixture: ComponentFixture<AsyncMultipleSearchSelect>;
  let component: AsyncMultipleSearchSelect;
  let componentRef: ComponentRef<AsyncMultipleSearchSelect>;

  // JSDOM lacks these; the popover, the command and the overlay use them on open.
  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    FakeIntersectionObserver.instances = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);

    TestBed.configureTestingModule({
      imports: [
        AsyncMultipleSearchSelect,
        TranslocoTestingModule.forRoot({
          langs: { en: { SelectedOptions: 'Selected options', ClearSearch: 'Clear search' } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });

    fixture = TestBed.createComponent(AsyncMultipleSearchSelect);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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

  const pick = async (label: string, within: ParentNode = document.body) => {
    const item = Array.from(within.querySelectorAll<HTMLElement>('[role="option"]')).find(
      (el) => el.textContent?.trim() === label,
    );
    expect(item, `row "${label}" must exist`).toBeTruthy();
    item?.click();
    await flush();
  };

  const searchInput = () => {
    const input = document.body.querySelector<HTMLInputElement>('input[brnCommandInput]');
    expect(input, 'search input must exist').toBeTruthy();
    return input as HTMLInputElement;
  };

  const type = async (text: string) => {
    const input = searchInput();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };

  const searchInputEl = () =>
    document.body.querySelector<HTMLInputElement>('input[brnCommandInput]') as HTMLInputElement;
  const press = async (key: string) => {
    searchInput().dispatchEvent(
      new KeyboardEvent('keydown', { key, keyCode: KEY_CODES[key], bubbles: true }),
    );
    await flush();
  };
  const optionElements = () =>
    Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));
  const expectNoHiddenRows = () => {
    for (const el of optionElements()) {
      expect(el.hasAttribute('data-hidden'), `row "${el.textContent?.trim()}"`).toBe(false);
    }
  };

  describe('a selected value never disappears because a search replaced the options', () => {
    it('reproduces the 2026-10-21 measurement: pick a, the search drops a, pick c keeps both', async () => {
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

    it('keeps a selected id outside the options rendered in the trigger and the group', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('selected', [A]);
      componentRef.setInput('options', [B, C]);
      await flush();
      await open();

      expect(triggerText()).toBe('A');
      expect(selectedGroupLabels()).toEqual(['A']);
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
    it('shows values that are not in the first page, using `selected`', async () => {
      const firstPage = Array.from({ length: 10 }, (_, i) => ({
        value: `o${i}`,
        label: `Option ${i}`,
      }));
      componentRef.setInput('value', ['p1', 'p2']);
      componentRef.setInput('selected', [
        { value: 'p1', label: 'Read' },
        { value: 'p2', label: 'Write' },
      ]);
      componentRef.setInput('options', firstPage);
      await flush();
      await open();

      expect(triggerText()).toBe('Read, Write');
      expect(selectedGroupLabels()).toEqual(['Read', 'Write']);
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

    it('does not mark the selected group as hidden (its rows must register with the group)', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      const group = selectedGroup();
      expect(group?.querySelector('[role="option"]')).not.toBeNull();
      expect(group?.hasAttribute('data-hidden')).toBe(false);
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

    it('shows the placeholder and no selected group when nothing is selected', async () => {
      componentRef.setInput('placeholder', 'Pick permissions');
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      expect(triggerText()).toBe('Pick permissions');
      expect(selectedGroup()).toBeUndefined();
      expect(mainOptionTexts()).toEqual(['A', 'B']);
    });

    it('carries the inputId on the trigger and disables it with `disabled`', async () => {
      componentRef.setInput('inputId', 'permissionIds');
      componentRef.setInput('disabled', true);
      await flush();

      expect(trigger().id).toBe('permissionIds');
      expect(trigger().disabled).toBe(true);
    });

    it('marks selected rows as checked and unselected rows as unchecked', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      const checked = Object.fromEntries(
        Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).map((el) => [
          el.textContent?.trim(),
          el.getAttribute('aria-checked'),
        ]),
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

    it('shows the empty message when the main list is empty and nothing is loading', async () => {
      componentRef.setInput('emptyMessage', 'Nothing here');
      componentRef.setInput('options', []);
      await flush();
      await open();

      expect(document.body.textContent).toContain('Nothing here');
      expect(document.body.querySelector('hlm-spinner')).toBeNull();
    });

    it('shows the spinner instead of the empty message while loading', async () => {
      componentRef.setInput('emptyMessage', 'Nothing here');
      componentRef.setInput('options', []);
      componentRef.setInput('loading', true);
      await flush();
      await open();

      expect(document.body.querySelector('hlm-spinner')).not.toBeNull();
      expect(document.body.textContent).not.toContain('Nothing here');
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

  describe('search is delegated to the host', () => {
    it('lists the host options as given, without client filtering', async () => {
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      await type('zz');

      expect(mainOptionTexts()).toEqual(['A', 'B']);
      expectNoHiddenRows();
    });

    it('does not filter the selected group by the search text', async () => {
      componentRef.setInput('value', ['a']);
      componentRef.setInput('options', [A, B]);
      await flush();
      await open();

      await type('zz');

      expect(selectedGroupLabels()).toEqual(['A']);
      expectNoHiddenRows();
    });

    describe('keyboard', () => {
      it('Enter after the host replaced the options acts on the first match', async () => {
        componentRef.setInput('value', ['a']);
        componentRef.setInput('options', [A, B]);
        await flush();
        await open();

        await type('char');
        componentRef.setInput('options', [{ value: 'charlie', label: 'Charlie' }]);
        await flush();
        await press('Enter');

        expect(component.value()).toEqual(['a', 'charlie']);
      });

      it('Enter after typing acts on the first main row, not on the selected group', async () => {
        componentRef.setInput('value', ['a']);
        componentRef.setInput('options', [A, B, C]);
        await flush();
        await open();

        await type('b');
        await press('Enter');

        expect(component.value()).toEqual(['a', 'b']);
      });

      it('never highlights a selected row when the host returns no match', async () => {
        componentRef.setInput('value', ['a']);
        componentRef.setInput('options', [A, B]);
        await flush();
        await open();

        await type('char');
        componentRef.setInput('options', []);
        await flush();
        await press('Enter');

        expect(component.value()).toEqual(['a']);
        expect(optionElements().some((el) => el.getAttribute('data-selected') === 'true')).toBe(
          false,
        );
      });

      it('keeps the active row and the scroll position when the host appends a page', async () => {
        componentRef.setInput('options', [A, B, C]);
        await flush();
        await open();
        await press('ArrowDown');
        const activeText = () =>
          optionElements()
            .find((el) => el.getAttribute('data-selected') === 'true')
            ?.textContent?.trim();
        expect(activeText()).toBe('B');
        const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView');

        componentRef.setInput('options', [A, B, C, D, E]);
        await flush();

        expect(scrollSpy).not.toHaveBeenCalled();
        expect(activeText()).toBe('B');
        scrollSpy.mockRestore();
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
            const start = optionElements().indexOf(this as HTMLElement) * 10;
            if (start < top) top = start;
            else if (start + 10 > top + 50) top = start + 10 - 50;
          });

        await pick('D');

        const active = optionElements().find((el) => el.getAttribute('data-selected') === 'true');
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

      it('skips a disabled row at the target position', async () => {
        componentRef.setInput('options', [A, { ...B, disabled: true }, C]);
        await flush();
        await open();

        await press('Enter');

        const active = optionElements().find((el) => el.getAttribute('data-selected') === 'true');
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
            top = optionElements().indexOf(this as HTMLElement) * 10;
          });

        await pick('E');
        const afterToggle = top;

        expect(afterToggle).toBeGreaterThan(0);
        expect(component.value()).toEqual(['e']);
        scrollSpy.mockRestore();
      });
    });

    describe('closing the panel', () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      it('resets the host search and lets the same text be searched again after reopening', async () => {
        componentRef.setInput('debounce', 300);
        componentRef.setInput('options', [A]);
        await flush();
        await open();
        const emitted: string[] = [];
        component.searchChange.subscribe((v) => emitted.push(v));

        vi.useFakeTimers();
        await type('zz');
        vi.advanceTimersByTime(300);
        expect(emitted).toEqual(['zz']);

        await closePanel();
        expect(emitted).toEqual(['zz', '']);

        await open();
        await type('zz');
        vi.advanceTimersByTime(300);

        expect(emitted).toEqual(['zz', '', 'zz']);
      });

      it('does not emit when nothing was searched', async () => {
        componentRef.setInput('options', [A]);
        await flush();
        await open();
        const emitted: string[] = [];
        component.searchChange.subscribe((v) => emitted.push(v));

        await closePanel();

        expect(emitted).toEqual([]);
      });
    });

    describe('debounce', () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      it('emits one searchChange with the last text after the debounce elapses', async () => {
        componentRef.setInput('debounce', 300);
        componentRef.setInput('options', [A]);
        await flush();
        await open();
        const emitted: string[] = [];
        component.searchChange.subscribe((v) => emitted.push(v));

        vi.useFakeTimers();
        await type('a');
        await type('ab');
        await type('abc');
        expect(emitted).toEqual([]);

        vi.advanceTimersByTime(300);

        expect(emitted).toEqual(['abc']);
      });
    });
  });

  describe('scrolling to the end requests the next page', () => {
    const sentinelVisible = () => {
      const observer = FakeIntersectionObserver.instances.at(-1);
      expect(observer, 'the sentinel observer must be registered').toBeTruthy();
      observer?.callback([{ isIntersecting: true }]);
    };

    it('emits loadMore when the sentinel becomes visible and options is not empty', async () => {
      let loadMoreCount = 0;
      component.loadMore.subscribe(() => loadMoreCount++);
      componentRef.setInput('options', [A]);
      await flush();
      await open();

      sentinelVisible();

      expect(loadMoreCount).toBe(1);
    });

    it('does not emit loadMore on an empty list', async () => {
      let loadMoreCount = 0;
      component.loadMore.subscribe(() => loadMoreCount++);
      componentRef.setInput('options', []);
      await flush();
      await open();

      sentinelVisible();

      expect(loadMoreCount).toBe(0);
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

    describe('clearing', () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      it('empties the search, tells the host at once, keeps the panel open and focuses the input', async () => {
        componentRef.setInput('debounce', 300);
        componentRef.setInput('options', [A, B]);
        await flush();
        await open();
        const emitted: string[] = [];
        component.searchChange.subscribe((v) => emitted.push(v));
        vi.useFakeTimers();
        await type('zz');
        vi.advanceTimersByTime(300);
        expect(emitted).toEqual(['zz']);

        clearButton()?.click();
        await flush();

        expect(emitted).toEqual(['zz', '']);
        expect(input()?.value).toBe('');
        expect(clearButton()).toBeNull();
        expect(document.activeElement).toBe(input());
      });
    });
  });
});
