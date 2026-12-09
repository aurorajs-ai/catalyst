import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { encodeFilterTree } from '../lib/filter-tree-codec';
import { buildWorkingStateMetadata, parseWorkingState } from '../lib/parse-working-state';
import type { FilterableColumn, FilterLeaf, FilterTree } from '../types';
import { FilterBuilder } from './filter-builder.component';
import { FilterCondition } from './filter-condition.component';

const TRANSLATIONS = {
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
  { key: 'amount', label: 'Amount', filter: { type: 'number' }, operators: ['between', 'equals'] },
];

const NAME_ACME: FilterTree = { and: [{ c: 'name', o: 'contains', v: 'acme' }] };

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

describe('FilterBuilder', () => {
  let fixture: ComponentFixture<FilterBuilder>;
  let applied: Array<FilterTree | null>;
  let cancelled: number;
  let cleared: number;

  const flush = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const render = async (value: FilterTree | null) => {
    TestBed.configureTestingModule({
      imports: [
        FilterBuilder,
        TranslocoTestingModule.forRoot({
          langs: { en: TRANSLATIONS },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    fixture = TestBed.createComponent(FilterBuilder);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('value', value);
    applied = [];
    cancelled = 0;
    cleared = 0;
    fixture.componentInstance.apply.subscribe((tree) => applied.push(tree));
    fixture.componentInstance.cancel.subscribe(() => (cancelled += 1));
    fixture.componentInstance.cleared.subscribe(() => (cleared += 1));
    await flush();
  };

  const root = () => fixture.nativeElement as HTMLElement;
  const buttons = (text: string) =>
    [...root().querySelectorAll<HTMLButtonElement>('button')].filter(
      (button) => button.textContent?.trim() === text,
    );
  const button = (text: string) => {
    const [found] = buttons(text);
    if (found === undefined) throw new Error(`no button "${text}"`);
    return found;
  };
  const click = async (element: HTMLElement) => {
    element.click();
    await flush();
  };
  const conditions = () => root().querySelectorAll('au-filter-condition');
  const textInputs = () => [...root().querySelectorAll<HTMLInputElement>('input[hlmInput]')];
  const type = async (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };
  const switches = () => [...root().querySelectorAll<HTMLElement>('hlm-toggle-group')];
  const toggleItem = (group: HTMLElement, value: string) =>
    group.querySelector<HTMLButtonElement>(
      `button[data-value="${value}"], button[value="${value}"]`,
    );

  describe('draft', () => {
    it('copies the value and never mutates it', async () => {
      const value = deepFreeze<FilterTree>({ and: [{ c: 'name', o: 'contains', v: 'acme' }] });
      await render(value);

      await type(textInputs()[0], 'globex');
      await click(button('+ condition'));
      await type(textInputs()[1], 'x');
      await click(button('Apply'));

      expect(value).toEqual({ and: [{ c: 'name', o: 'contains', v: 'acme' }] });
      expect(applied).toEqual([
        {
          and: [
            { c: 'name', o: 'contains', v: 'globex' },
            { c: 'name', o: 'contains', v: 'x' },
          ],
        },
      ]);
    });

    it('starts empty when there is no value', async () => {
      await render(null);

      expect(conditions()).toHaveLength(0);
    });

    it('ignores a native change event of an inner input', async () => {
      await render(NAME_ACME);

      textInputs()[0].value = 'globex';
      textInputs()[0].dispatchEvent(new Event('input', { bubbles: true }));
      textInputs()[0].dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
      await click(button('Apply'));

      expect(applied).toEqual([{ and: [{ c: 'name', o: 'contains', v: 'globex' }] }]);
    });
  });

  describe('groups', () => {
    const WITH_SUBGROUP: FilterTree = {
      and: [
        { c: 'name', o: 'contains', v: 'acme' },
        {
          or: [
            { c: 'name', o: 'equals', v: 'a' },
            { c: 'amount', o: 'equals', v: '5' },
          ],
        },
      ],
    };

    it('renders one AND/OR switch per group', async () => {
      await render(WITH_SUBGROUP);

      expect(switches()).toHaveLength(2);
    });

    it('offers "+ condition" in every group', async () => {
      await render(WITH_SUBGROUP);

      expect(buttons('+ condition')).toHaveLength(2);
    });

    it('offers "+ group" only at the root, never inside a subgroup', async () => {
      await render(WITH_SUBGROUP);

      const addGroup = buttons('+ group');
      expect(addGroup).toHaveLength(1);
      expect(addGroup[0].closest('[data-subgroup]')).toBeNull();
      expect(root().querySelector('[data-subgroup]')?.textContent).not.toContain('+ group');
    });

    it('switches the operator of one group only', async () => {
      await render(WITH_SUBGROUP);

      await click(toggleItem(switches()[0], 'or') as HTMLElement);
      await click(button('Apply'));

      expect(applied).toEqual([
        {
          or: [
            { c: 'name', o: 'contains', v: 'acme' },
            {
              or: [
                { c: 'name', o: 'equals', v: 'a' },
                { c: 'amount', o: 'equals', v: '5' },
              ],
            },
          ],
        },
      ]);
    });

    it('keeps the active operator selected when it is clicked again', async () => {
      await render(WITH_SUBGROUP);
      const and = toggleItem(switches()[0], 'and')!;
      expect(and.getAttribute('aria-pressed')).toBe('true');

      await click(and);

      expect(and.getAttribute('aria-pressed')).toBe('true');
    });

    it('adds a condition on the first column to the group it belongs to', async () => {
      await render(WITH_SUBGROUP);

      // The subgroup renders before the root's own buttons, so its "+ condition" comes first.
      await click(buttons('+ condition')[0]);
      await type(textInputs()[3], 'z');
      await click(button('Apply'));

      expect(applied).toEqual([
        {
          and: [
            { c: 'name', o: 'contains', v: 'acme' },
            {
              or: [
                { c: 'name', o: 'equals', v: 'a' },
                { c: 'amount', o: 'equals', v: '5' },
                { c: 'name', o: 'contains', v: 'z' },
              ],
            },
          ],
        },
      ]);
    });

    it('adds an empty subgroup at the root, which cannot be applied until it has a condition', async () => {
      await render(NAME_ACME);

      await click(button('+ group'));

      expect(root().querySelectorAll('[data-subgroup]')).toHaveLength(1);
      expect(button('Apply').disabled).toBe(true);
    });

    const ACME: FilterLeaf = { c: 'name', o: 'contains', v: 'acme' };
    const Z: FilterLeaf = { c: 'name', o: 'contains', v: 'z' };

    it.each([
      {
        title: 'and root',
        value: { and: [ACME] } as FilterTree,
        expected: { and: [ACME, { or: [Z] }] } as FilterTree,
      },
      {
        title: 'or root',
        value: { or: [ACME] } as FilterTree,
        expected: { or: [ACME, { and: [Z] }] } as FilterTree,
      },
    ])('creates the subgroup of an $title with the opposite operator', async (testCase) => {
      await render(testCase.value);

      await click(button('+ group'));
      // The new subgroup is empty and renders before the root's own buttons.
      await click(buttons('+ condition')[0]);
      await type(textInputs().at(-1) as HTMLInputElement, 'z');
      await click(button('Apply'));

      expect(applied).toEqual([testCase.expected]);
    });

    it('removes a condition and a whole subgroup', async () => {
      await render(WITH_SUBGROUP);

      const removeButtons = () => [
        ...root().querySelectorAll<HTMLButtonElement>('button[aria-label="Delete"]'),
      ];
      await click(removeButtons()[0]);
      await click(button('Apply'));

      expect(applied.at(-1)).toEqual({
        and: [
          {
            or: [
              { c: 'name', o: 'equals', v: 'a' },
              { c: 'amount', o: 'equals', v: '5' },
            ],
          },
        ],
      });
    });
  });

  describe('clear, apply and cancel', () => {
    it('clears the draft and reports it on cleared, without apply', async () => {
      await render(NAME_ACME);

      await click(button('Clear'));

      expect(conditions()).toHaveLength(0);
      expect(cleared).toBe(1);
      expect(applied).toEqual([]);
    });

    it('applies null when the draft is empty from the start', async () => {
      await render(null);

      expect(button('Apply').disabled).toBe(false);
      await click(button('Apply'));

      expect(applied).toEqual([null]);
    });

    it('applies the draft as it stands', async () => {
      await render(NAME_ACME);

      await click(button('Apply'));

      expect(applied).toEqual([NAME_ACME]);
    });

    it('emits cancel without applying', async () => {
      await render(NAME_ACME);
      await type(textInputs()[0], 'globex');

      await click(button('Cancel'));

      expect(cancelled).toBe(1);
      expect(applied).toEqual([]);
    });
  });

  describe('Apply is disabled while the draft would be rejected by the parser', () => {
    it('is disabled while a condition has no value', async () => {
      await render(NAME_ACME);

      await type(textInputs()[0], '');

      expect(button('Apply').disabled).toBe(true);
    });

    it('is disabled for a between with both bounds empty and enabled with one bound', async () => {
      await render({ and: [{ c: 'amount', o: 'between', v: ['', ''] }] });
      expect(button('Apply').disabled).toBe(true);

      const numbers = [...root().querySelectorAll<HTMLInputElement>('input[type="number"]')];
      await type(numbers[0], '10');

      expect(button('Apply').disabled).toBe(false);
    });

    it('is disabled for a number that is not a plain decimal', async () => {
      await render({ and: [{ c: 'amount', o: 'equals', v: '' }] });

      await type(root().querySelector<HTMLInputElement>('input[type="number"]')!, '1e3');

      expect(button('Apply').disabled).toBe(true);
    });

    it('is disabled while a subgroup is empty', async () => {
      await render({
        and: [{ c: 'name', o: 'contains', v: 'acme' }, { or: [] }],
      });

      expect(button('Apply').disabled).toBe(true);
    });
  });

  describe('parser round trip', () => {
    it('emits a tree the parser accepts unchanged for the same columns', async () => {
      await render(null);

      await click(button('+ condition'));
      await type(textInputs()[0], 'acme');
      await click(button('+ group'));
      await click(buttons('+ condition')[0]);
      const condition = fixture.debugElement.queryAll(By.directive(FilterCondition))[1];
      condition.componentInstance.change.emit({ c: 'amount', o: 'between', v: ['5', ''] });
      await flush();
      await click(button('Apply'));

      const tree = applied[0] as FilterTree;
      const metadata = buildWorkingStateMetadata(
        COLUMNS.map((column) => ({
          id: column.key,
          filterable: true as const,
          filter: column.filter,
        })),
        { operators: Object.fromEntries(COLUMNS.map((column) => [column.key, column.operators])) },
      );
      const parsed = parseWorkingState({ filter: encodeFilterTree(tree) }, metadata);

      expect(parsed.filter).toBe('valid');
      expect(parsed.state.filter).toEqual(tree);
    });
  });
});
