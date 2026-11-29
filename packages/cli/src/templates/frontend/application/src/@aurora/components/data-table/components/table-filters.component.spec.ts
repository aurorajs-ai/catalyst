import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ColumnFilter, LabeledColumn } from '../types';
import { TableFilters } from './table-filters.component';

const COLUMNS: LabeledColumn[] = [{ key: 'name', label: 'Name' }];

const FILTER: ColumnFilter = {
  column: 'name',
  columnLabel: 'Name',
  operator: 'contains',
  value: 'acme',
};

/**
 * Same strategy as `table-export.component.spec.ts`: the Spartan/Transloco template is stripped so
 * the component runs in JSDOM; the chips are rendered from `activeFilters()`, which is asserted.
 */
function createComponent() {
  TestBed.configureTestingModule({ imports: [TableFilters] });
  TestBed.overrideComponent(TableFilters, { set: { imports: [], template: '' } });
  const fixture = TestBed.createComponent(TableFilters);
  fixture.componentRef.setInput('columns', COLUMNS);
  const emitted: ColumnFilter[][] = [];
  fixture.componentInstance.filtersChange.subscribe((filters) => emitted.push(filters));
  return { fixture, emitted };
}

describe('TableFilters controlled value', () => {
  it('syncs the value input into activeFilters without emitting filtersChange', () => {
    const { fixture, emitted } = createComponent();

    fixture.componentRef.setInput('value', [FILTER]);
    fixture.detectChanges();

    expect(fixture.componentInstance.activeFilters()).toEqual([FILTER]);
    expect(emitted).toEqual([]);
  });

  it('clears the active filters when the value is set to [] without emitting', () => {
    const { fixture, emitted } = createComponent();
    fixture.componentRef.setInput('value', [FILTER]);
    fixture.detectChanges();

    fixture.componentRef.setInput('value', []);
    fixture.detectChanges();

    expect(fixture.componentInstance.activeFilters()).toEqual([]);
    expect(emitted).toEqual([]);
  });

  it('leaves the filters alone while the value input is undefined', () => {
    const { fixture } = createComponent();
    fixture.componentInstance.filterColumn.set('name');
    fixture.componentInstance.filterValue.set('x');
    fixture.componentInstance.addFilter();

    fixture.detectChanges();

    expect(fixture.componentInstance.activeFilters()).toHaveLength(1);
  });

  it('still emits filtersChange for a filter the user adds', () => {
    const { fixture, emitted } = createComponent();
    fixture.componentRef.setInput('value', [FILTER]);
    fixture.detectChanges();

    fixture.componentInstance.filterColumn.set('name');
    fixture.componentInstance.filterValue.set('beta');
    fixture.componentInstance.addFilter();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual([
      FILTER,
      { column: 'name', columnLabel: 'Name', operator: 'contains', value: 'beta' },
    ]);
  });
});

describe('TableFilters chip label', () => {
  it('reflects the current column label, not the one captured when the filter was restored', () => {
    const { fixture } = createComponent();
    const restored: ColumnFilter = { ...FILTER, columnLabel: 'common.name.key' };
    fixture.componentRef.setInput('value', [restored]);
    fixture.detectChanges();

    expect(fixture.componentInstance.chipLabel(restored)).toBe('Name');

    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Nombre' }]);
    expect(fixture.componentInstance.chipLabel(restored)).toBe('Nombre');
  });

  it('falls back to the stored label when the column is no longer declared', () => {
    const { fixture } = createComponent();

    expect(
      fixture.componentInstance.chipLabel({ ...FILTER, column: 'gone', columnLabel: 'Gone' }),
    ).toBe('Gone');
  });
});
