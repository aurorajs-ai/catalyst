import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { AsyncMultipleSearchSelect } from '../../async-multiple-search-select/async-multiple-search-select.component';
import { DatePicker } from '../../date-picker/date-picker.component';
import { DateTimePicker } from '../../datetime-picker/datetime-picker.component';
import { MultipleSearchSelect } from '../../multiple-search-select/multiple-search-select.component';
import type { FilterableColumn, FilterLeaf, RelationFilterSource } from '../types';
import { FilterCondition } from './filter-condition.component';

const TRANSLATIONS = {
  Contains: 'contains',
  Equals: 'equals',
  StartsWith: 'starts with',
  EndsWith: 'ends with',
  GreaterThan: 'greater than',
  LessThan: 'less than',
  Between: 'between',
  IsOneOf: 'is one of',
  IsNoneOf: 'is none of',
  HasAnyOf: 'has any of',
  Yes: 'Yes',
  No: 'No',
  Delete: 'Delete',
  NoResults: 'No results',
  SearchPlaceholder: 'Filter...',
  From: 'From',
  To: 'To',
  billing: { invoice: { Status: { PAID: 'Paid' } } },
};

const COLUMNS: FilterableColumn[] = [
  {
    key: 'name',
    label: 'Name',
    filter: { type: 'text' },
    operators: ['contains', 'equals', 'startsWith', 'endsWith'],
  },
  { key: 'amount', label: 'Amount', filter: { type: 'number' }, operators: ['equals', 'between'] },
  { key: 'issuedOn', label: 'Issued', filter: { type: 'date' }, operators: ['between'] },
  { key: 'sentAt', label: 'Sent', filter: { type: 'dateTime' }, operators: ['between'] },
  { key: 'active', label: 'Active', filter: { type: 'boolean' }, operators: ['equals'] },
  {
    key: 'status',
    label: 'Status',
    filter: { type: 'enum', options: ['PAID', 'OPEN'], i18nPrefix: 'billing.invoice.Status' },
    operators: ['in', 'notIn'],
  },
  {
    key: 'kinds',
    label: 'Kinds',
    filter: { type: 'enumArray', options: ['A', 'B'], i18nPrefix: 'billing.invoice.Kind' },
    operators: ['overlap'],
  },
  { key: 'tags', label: 'Tags', filter: { type: 'textArray' }, operators: ['contains'] },
  {
    key: 'legalEntity.name',
    label: 'Legal entity',
    filter: { type: 'relation', field: 'legalEntityId' },
    operators: ['in', 'notIn'],
  },
  {
    key: 'cf.note',
    label: 'Note',
    filter: { type: 'text' },
    operators: ['contains', 'equals', 'startsWith', 'endsWith', 'greaterThan', 'lessThan'],
  },
];

function fakeSource(): RelationFilterSource & {
  searches: string[];
  loadMores: number;
  firstPageLoads: number;
} {
  const searches: string[] = [];
  const state = { loadMores: 0, firstPageLoads: 0 };
  return {
    options: signal([{ value: 'id-2', label: 'Globex' }]),
    loading: signal(true),
    labels: signal(new Map([['id-1', 'Acme']])),
    onSearch: (term) => searches.push(term),
    onLoadMore: () => {
      state.loadMores += 1;
    },
    loadFirstPage: () => {
      state.firstPageLoads += 1;
    },
    findByIds: () => Promise.resolve(new Set<string>()),
    searches,
    get firstPageLoads() {
      return state.firstPageLoads;
    },
    get loadMores() {
      return state.loadMores;
    },
  };
}

describe('FilterCondition', () => {
  let fixture: ComponentFixture<FilterCondition>;
  let emitted: FilterLeaf[];
  let removed: number;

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

  const render = async (leaf: FilterLeaf, relationSources = {}) => {
    TestBed.configureTestingModule({
      imports: [
        FilterCondition,
        TranslocoTestingModule.forRoot({
          langs: { en: TRANSLATIONS },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    fixture = TestBed.createComponent(FilterCondition);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('leaf', leaf);
    fixture.componentRef.setInput('relationSources', relationSources);
    emitted = [];
    removed = 0;
    fixture.componentInstance.change.subscribe((next) => emitted.push(next));
    fixture.componentInstance.remove.subscribe(() => (removed += 1));
    await flush();
  };

  const flush = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const root = () => fixture.nativeElement as HTMLElement;
  const textInputs = () => [...root().querySelectorAll<HTMLInputElement>('input[hlmInput]')];
  const numberInputs = () => [...root().querySelectorAll<HTMLInputElement>('input[type="number"]')];
  const selects = () => [...root().querySelectorAll<HTMLSelectElement>('select')];
  const optionTexts = (select: HTMLSelectElement) =>
    [...select.options].map((option) => option.textContent?.trim());

  const type = async (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };

  const choose = async (select: HTMLSelectElement, value: string) => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
  };

  describe('control per filter type', () => {
    it('renders one hlmInput for a text column and emits the typed value', async () => {
      await render({ c: 'name', o: 'contains', v: '' });

      expect(textInputs()).toHaveLength(1);
      await type(textInputs()[0], 'acme');
      expect(emitted).toEqual([{ c: 'name', o: 'contains', v: 'acme' }]);
    });

    it('renders one hlmInput for a textArray column', async () => {
      await render({ c: 'tags', o: 'contains', v: '' });

      expect(textInputs()).toHaveLength(1);
      await type(textInputs()[0], 'urgent');
      expect(emitted).toEqual([{ c: 'tags', o: 'contains', v: 'urgent' }]);
    });

    it('renders one number input for number equals', async () => {
      await render({ c: 'amount', o: 'equals', v: '' });

      expect(numberInputs()).toHaveLength(1);
      await type(numberInputs()[0], '15');
      expect(emitted).toEqual([{ c: 'amount', o: 'equals', v: '15' }]);
    });

    it('renders two number inputs for between and keeps an open bound as an empty string', async () => {
      await render({ c: 'amount', o: 'between', v: ['', ''] });

      expect(numberInputs()).toHaveLength(2);
      await type(numberInputs()[0], '10');
      expect(emitted).toEqual([{ c: 'amount', o: 'between', v: ['10', ''] }]);
    });

    it('keeps the other bound when one bound of between changes', async () => {
      await render({ c: 'amount', o: 'between', v: ['10', ''] });

      await type(numberInputs()[1], '20');

      expect(emitted).toEqual([{ c: 'amount', o: 'between', v: ['10', '20'] }]);
    });

    it('renders two au-date-picker for a date column', async () => {
      await render({ c: 'issuedOn', o: 'between', v: ['', ''] });

      const pickers = fixture.debugElement.queryAll(By.directive(DatePicker));
      expect(pickers).toHaveLength(2);
      pickers[1].componentInstance.value.set('2026-01-31');
      await flush();
      expect(emitted).toEqual([{ c: 'issuedOn', o: 'between', v: ['', '2026-01-31'] }]);
    });

    it('renders two au-datetime-picker for a dateTime column', async () => {
      await render({ c: 'sentAt', o: 'between', v: ['', ''] });

      const pickers = fixture.debugElement.queryAll(By.directive(DateTimePicker));
      expect(pickers).toHaveLength(2);
      pickers[0].componentInstance.value.set('2026-01-01T08:00:00.000Z');
      await flush();
      expect(emitted).toEqual([{ c: 'sentAt', o: 'between', v: ['2026-01-01T08:00:00.000Z', ''] }]);
    });

    it('renders a Yes / No select for a boolean column', async () => {
      await render({ c: 'active', o: 'equals', v: '' });

      const valueSelect = selects()[2];
      expect(optionTexts(valueSelect)).toEqual(['', 'Yes', 'No']);
      await choose(valueSelect, 'true');
      expect(emitted).toEqual([{ c: 'active', o: 'equals', v: 'true' }]);
    });

    it('renders a multi-select with resolveEnumLabel labels for an enum column', async () => {
      await render({ c: 'status', o: 'in', v: [] });

      const select = fixture.debugElement.query(By.directive(MultipleSearchSelect));
      expect(select.componentInstance.options()).toEqual([
        { value: 'PAID', label: 'Paid' },
        { value: 'OPEN', label: 'OPEN' },
      ]);
      select.componentInstance.value.set(['PAID']);
      await flush();
      expect(emitted).toEqual([{ c: 'status', o: 'in', v: ['PAID'] }]);
    });

    it('renders the same multi-select for an enumArray column with overlap', async () => {
      await render({ c: 'kinds', o: 'overlap', v: [] });

      const select = fixture.debugElement.query(By.directive(MultipleSearchSelect));
      select.componentInstance.value.set(['A', 'B']);
      await flush();
      expect(emitted).toEqual([{ c: 'kinds', o: 'overlap', v: ['A', 'B'] }]);
    });

    it('throws when a relation column has no entry in relationSources', async () => {
      await expect(render({ c: 'legalEntity.name', o: 'in', v: ['id-1'] }, {})).rejects.toThrow(
        'no relation source for "legalEntity.name"',
      );
    });

    it('binds the relation control to its source and builds selected from labels()', async () => {
      const source = fakeSource();
      await render(
        { c: 'legalEntity.name', o: 'in', v: ['id-1', 'id-2'] },
        { 'legalEntity.name': source },
      );

      const select = fixture.debugElement.query(By.directive(AsyncMultipleSearchSelect));
      const instance = select.componentInstance as AsyncMultipleSearchSelect;
      expect(instance.options()).toEqual([{ value: 'id-2', label: 'Globex' }]);
      expect(instance.loading()).toBe(true);
      expect(instance.value()).toEqual(['id-1', 'id-2']);
      // id-2 has no label in the map yet: it is left out and the control falls back to the id.
      expect(instance.selected()).toEqual([{ value: 'id-1', label: 'Acme' }]);

      instance.searchChange.emit('glob');
      instance.loadMore.emit();
      expect(source.searches).toEqual(['glob']);
      expect(source.loadMores).toBe(1);

      instance.value.set(['id-1']);
      await flush();
      expect(emitted).toEqual([{ c: 'legalEntity.name', o: 'in', v: ['id-1'] }]);
    });

    it('loads the first page of the relation source once when it renders a relation control', async () => {
      const source = fakeSource();
      await render({ c: 'legalEntity.name', o: 'in', v: [] }, { 'legalEntity.name': source });
      await flush();

      expect(source.firstPageLoads).toBe(1);
    });

    it('does not load any relation source for a non-relation condition', async () => {
      const source = fakeSource();
      await render({ c: 'name', o: 'contains', v: '' }, { 'legalEntity.name': source });

      expect(source.firstPageLoads).toBe(0);
    });

    it('keeps free text and the six operators for a custom-field column', async () => {
      await render({ c: 'cf.note', o: 'greaterThan', v: '' });

      expect(textInputs()).toHaveLength(1);
      expect(optionTexts(selects()[1])).toEqual([
        'contains',
        'equals',
        'starts with',
        'ends with',
        'greater than',
        'less than',
      ]);
    });
  });

  describe('editing', () => {
    it('lists the columns and the operators of the selected column', async () => {
      await render({ c: 'name', o: 'contains', v: '' });

      expect(optionTexts(selects()[0])).toContain('Legal entity');
      expect(optionTexts(selects()[1])).toEqual(['contains', 'equals', 'starts with', 'ends with']);
      expect(selects()[0].value).toBe('name');
      expect(selects()[1].value).toBe('contains');
    });

    it('resets operator and value to the first operator of the new type when the column changes', async () => {
      await render({ c: 'name', o: 'equals', v: 'acme' });

      await choose(selects()[0], 'amount');

      expect(emitted).toEqual([{ c: 'amount', o: 'equals', v: '' }]);
    });

    it('resets to an open range when the new column starts with between', async () => {
      await render({ c: 'name', o: 'equals', v: 'acme' });

      await choose(selects()[0], 'issuedOn');

      expect(emitted).toEqual([{ c: 'issuedOn', o: 'between', v: ['', ''] }]);
    });

    it('changes the operator and resets the value when its shape changes', async () => {
      await render({ c: 'amount', o: 'equals', v: '15' });

      await choose(selects()[1], 'between');

      expect(emitted).toEqual([{ c: 'amount', o: 'between', v: ['', ''] }]);
    });

    it('keeps the value when the operator change keeps its shape', async () => {
      await render({ c: 'name', o: 'contains', v: 'acme' });

      await choose(selects()[1], 'startsWith');

      expect(emitted).toEqual([{ c: 'name', o: 'startsWith', v: 'acme' }]);
    });

    it('emits remove from the remove button', async () => {
      await render({ c: 'name', o: 'contains', v: '' });

      root().querySelector<HTMLButtonElement>('button[aria-label="Delete"]')?.click();

      expect(removed).toBe(1);
    });
  });
});
