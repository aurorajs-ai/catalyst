import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { FilterableColumn, FilterTree } from '../types';
import { TableFilters } from './table-filters.component';

const TRANSLATIONS = {
  Filters: 'Filters',
  ActiveFilters: 'Active filters',
  ActiveFiltersCount: 'Active filters: {{count}}',
  Close: 'Close',
  Contains: 'contains',
  Equals: 'equals',
  StartsWith: 'starts with',
  EndsWith: 'ends with',
  Between: 'between',
  And: 'And',
  Or: 'Or',
  AddCondition: '+ condition',
  AddGroup: '+ group',
  Apply: 'Apply',
  Clear: 'Clear',
  Cancel: 'Cancel',
  Delete: 'Delete',
  From: 'From',
  To: 'To',
  Value: 'Value...',
};

const COLUMNS: FilterableColumn[] = [
  {
    key: 'name',
    label: 'Name',
    filter: { type: 'text' },
    operators: ['contains', 'equals', 'startsWith', 'endsWith'],
  },
  { key: 'amount', label: 'Amount', filter: { type: 'number' }, operators: ['equals', 'between'] },
];

const NAME_LEAF = { c: 'name', o: 'contains', v: 'acme' } as const;
const AMOUNT_LEAF = { c: 'amount', o: 'equals', v: '5' } as const;
const SUBGROUP = { and: [AMOUNT_LEAF, { c: 'name', o: 'equals', v: 'x' }] } as const;

const TWO_NODES: FilterTree = { or: [NAME_LEAF, SUBGROUP] };

describe('TableFilters', () => {
  let fixture: ComponentFixture<TableFilters>;
  let emitted: Array<FilterTree | null>;

  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  const flush = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const render = async (value?: FilterTree | null) => {
    TestBed.configureTestingModule({
      imports: [
        TableFilters,
        TranslocoTestingModule.forRoot({
          langs: { en: TRANSLATIONS },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    fixture = TestBed.createComponent(TableFilters);
    fixture.componentRef.setInput('columns', COLUMNS);
    if (value !== undefined) fixture.componentRef.setInput('value', value);
    emitted = [];
    fixture.componentInstance.filtersChange.subscribe((tree) => emitted.push(tree));
    await flush();
  };

  const root = () => fixture.nativeElement as HTMLElement;
  const activeTrigger = () =>
    root().querySelector<HTMLButtonElement>('button[data-active-filters-trigger]');
  /** The chips live in the active-filters popover, which renders in the overlay container. */
  const chips = () => [
    ...document.querySelectorAll<HTMLElement>('hlm-popover-content [data-filter-chip]'),
  ];
  const chipTexts = () => chips().map((chip) => chip.textContent?.replace(/\s+/g, ' ').trim());
  const trigger = () => root().querySelector<HTMLButtonElement>('button[data-filter-trigger]')!;
  const openActive = async () => {
    activeTrigger()!.click();
    await flush();
  };
  const removeChip = async (index: number) => {
    chips()[index].querySelector<HTMLButtonElement>('button')!.click();
    await flush();
  };
  const popoverButton = (text: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('hlm-popover-content button')].find(
      (button) => button.textContent?.trim() === text,
    );
  const conditionCount = () => document.querySelectorAll('au-filter-condition').length;
  const removeFirstCondition = async () => {
    document
      .querySelector<HTMLButtonElement>('au-filter-condition button[aria-label="Delete"]')!
      .click();
    await flush();
  };
  const overlayButton = (text: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('hlm-sheet-content button')].find(
      (button) => button.textContent?.trim() === text,
    );

  afterEach(() => {
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  describe('active filters', () => {
    it('keeps the chips out of the toolbar', async () => {
      await render(TWO_NODES);

      expect(root().querySelectorAll('[data-filter-chip]')).toHaveLength(0);
    });

    it('shows the active-filters button with the number of root nodes', async () => {
      await render(TWO_NODES);

      expect(activeTrigger()?.textContent?.replace(/\s+/g, ' ')).toContain('2');
      expect(activeTrigger()?.getAttribute('aria-label')).toBe('Active filters: 2');
      expect(trigger().textContent).not.toMatch(/\d/);
    });

    it('hides the active-filters button when there is no filter', async () => {
      await render(null);

      expect(activeTrigger()).toBeNull();
    });

    it('opens a popover with one chip per root node, a subgroup being one chip', async () => {
      await render(TWO_NODES);

      await openActive();

      expect(chipTexts()).toEqual(['Name contains acme', '(Amount equals 5 And Name equals x)']);
    });

    it('removing a leaf chip emits the root without it and keeps the root operator', async () => {
      await render(TWO_NODES);
      await openActive();

      await removeChip(0);

      expect(emitted).toEqual([{ or: [SUBGROUP] }]);
      expect(chipTexts()).toEqual(['(Amount equals 5 And Name equals x)']);
    });

    it('removing a subgroup chip drops the whole subgroup and keeps the root operator', async () => {
      await render(TWO_NODES);
      await openActive();

      await removeChip(1);

      expect(emitted).toEqual([{ or: [NAME_LEAF] }]);
    });

    it('removing the last chip emits null, closes the popover and hides the button', async () => {
      await render({ and: [NAME_LEAF] });
      await openActive();

      await removeChip(0);

      expect(emitted).toEqual([null]);
      expect(document.querySelector('hlm-popover-content')).toBeNull();
      expect(activeTrigger()).toBeNull();
    });

    it('Clear in the popover emits null, closes the popover and hides the button', async () => {
      await render(TWO_NODES);
      await openActive();

      popoverButton('Clear')!.click();
      await flush();

      expect(emitted).toEqual([null]);
      expect(document.querySelector('hlm-popover-content')).toBeNull();
      expect(activeTrigger()).toBeNull();
    });
  });

  describe('controlled value', () => {
    it('syncs chips from the value input without emitting filtersChange', async () => {
      await render(null);

      fixture.componentRef.setInput('value', TWO_NODES);
      await flush();

      expect(activeTrigger()?.textContent).toContain('2');
      expect(emitted).toEqual([]);
    });

    it('clears the chips when the value is set to null from outside, without emitting', async () => {
      await render(TWO_NODES);

      fixture.componentRef.setInput('value', null);
      await flush();

      expect(activeTrigger()).toBeNull();
      expect(emitted).toEqual([]);
    });
  });

  describe('side panel', () => {
    it('opens the builder in an hlm-sheet', async () => {
      await render(TWO_NODES);
      expect(document.querySelector('au-filter-builder')).toBeNull();

      trigger().click();
      await flush();

      expect(document.querySelector('hlm-sheet-content au-filter-builder')).not.toBeNull();
    });

    it('closing without applying leaves the value unchanged and emits nothing', async () => {
      await render(TWO_NODES);
      trigger().click();
      await flush();

      await removeFirstCondition();
      overlayButton('Cancel')!.click();
      await flush();

      expect(emitted).toEqual([]);
      expect(activeTrigger()?.textContent).toContain('2');
    });

    describe('draft between openings', () => {
      const open = async () => {
        trigger().click();
        await flush();
      };

      it('closing with the close button keeps the edited draft for the next opening', async () => {
        await render(TWO_NODES);
        await open();
        await removeFirstCondition();

        overlayButton('Close')!.click();
        await flush();
        expect(document.querySelector('au-filter-builder')).toBeNull();
        await open();

        expect(emitted).toEqual([]);
        expect(activeTrigger()?.textContent).toContain('2');
        expect(conditionCount()).toBe(2);
      });

      it('Cancel discards the draft and reopens on the applied filter', async () => {
        await render(TWO_NODES);
        await open();
        await removeFirstCondition();

        overlayButton('Cancel')!.click();
        await flush();
        await open();

        expect(conditionCount()).toBe(3);
      });

      it('a new applied value replaces a kept draft', async () => {
        await render(TWO_NODES);
        await open();
        await removeFirstCondition();
        overlayButton('Close')!.click();
        await flush();
        expect(document.querySelector('au-filter-builder')).toBeNull();

        fixture.componentRef.setInput('value', { and: [NAME_LEAF] });
        await flush();
        await open();

        expect(conditionCount()).toBe(1);
      });
    });

    it('applying emits the draft, updates the chips and closes the panel', async () => {
      await render(TWO_NODES);
      trigger().click();
      await flush();

      await removeFirstCondition();
      overlayButton('Apply')!.click();
      await flush();

      expect(emitted).toEqual([{ or: [SUBGROUP] }]);
      expect(activeTrigger()?.textContent).toContain('1');
      expect(document.querySelector('au-filter-builder')).toBeNull();
    });

    it('Clear in the panel removes the filter at once and keeps the panel open and empty', async () => {
      await render(TWO_NODES);
      trigger().click();
      await flush();

      overlayButton('Clear')!.click();
      await flush();

      expect(emitted).toEqual([null]);
      expect(activeTrigger()).toBeNull();
      expect(document.querySelector('hlm-sheet-content au-filter-builder')).not.toBeNull();
      expect(conditionCount()).toBe(0);
      const rootOr = document.querySelector(
        'hlm-sheet-content hlm-toggle-group button[value="or"]',
      );
      expect(rootOr?.getAttribute('aria-pressed')).toBe('true');
    });

    it('Clear in the panel emits nothing when no filter is applied', async () => {
      await render(null);
      trigger().click();
      await flush();

      overlayButton('Clear')!.click();
      await flush();

      expect(emitted).toEqual([]);
    });
  });
});
