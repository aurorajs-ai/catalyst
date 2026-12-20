/**
 * Unit tests for column-helpers utilities.
 *
 * `applySortHeaders` is tested to verify it forwards `align` into the
 * `SortButton` flexRenderComponent inputs when the column declares it.
 */
import { flexRenderComponent } from '@tanstack/angular-table';
import type { DataTableColumnDef } from '../types';
import {
  applySortHeaders,
  derivePinningState,
  filterOperatorsOf,
  getExportableColumns,
  getFilterableColumns,
} from './column-helpers';

describe('applySortHeaders', () => {
  it('passes align to SortButton inputs when column declares align: "right"', () => {
    const col: DataTableColumnDef<Record<string, unknown>> = {
      id: 'amount',
      label: 'Amount',
      sortable: true,
      align: 'right',
    };

    const [result] = applySortHeaders([col]);

    // header is a factory function — invoke it to get the FlexRenderComponent descriptor
    expect(typeof result.header).toBe('function');
    const descriptor = (result.header as () => ReturnType<typeof flexRenderComponent>)();

    // The descriptor produced by flexRenderComponent carries the component reference
    // and the inputs object. Inspect inputs to verify align was forwarded.
    expect(descriptor).toBeTruthy();
    // flexRenderComponent returns a FlexRenderComponent object with a `component` and `inputs` field
    expect((descriptor as { inputs?: Record<string, unknown> }).inputs?.['align']).toBe('right');
    expect((descriptor as { inputs?: Record<string, unknown> }).inputs?.['label']).toBe('Amount');
  });

  it('passes align as undefined to SortButton inputs when column has no align', () => {
    const col: DataTableColumnDef<Record<string, unknown>> = {
      id: 'name',
      label: 'Name',
      sortable: true,
    };

    const [result] = applySortHeaders([col]);

    const descriptor = (result.header as () => ReturnType<typeof flexRenderComponent>)();
    expect((descriptor as { inputs?: Record<string, unknown> }).inputs?.['align']).toBeUndefined();
  });

  it('gives a non-sortable column a plain-text header with its label, so TanStack never renders the id', () => {
    const col: DataTableColumnDef<Record<string, unknown>> = {
      id: 'customField.ac31218',
      label: 'Name',
      sortable: false,
    };

    const [result] = applySortHeaders([col]);

    expect(typeof result.header).toBe('function');
    expect((result.header as () => unknown)()).toBe('Name');
  });

  it('resolves a function label of a non-sortable column on each render, so a language change re-translates it', () => {
    let lang = 'es';
    const col: DataTableColumnDef<Record<string, unknown>> = {
      id: 'businessPartner.tenant.name',
      label: () => (lang === 'es' ? 'Sociedad del partner' : 'Business Partner Company'),
    };

    const [result] = applySortHeaders([col]);
    const header = result.header as () => unknown;

    expect(header()).toBe('Sociedad del partner');
    lang = 'en';
    expect(header()).toBe('Business Partner Company');
  });

  it('does not add a header to a column without a label', () => {
    const col: DataTableColumnDef<Record<string, unknown>> = { id: 'actions', sortable: false };

    const [result] = applySortHeaders([col]);

    expect(result.header).toBeUndefined();
  });

  it('does not override an explicitly set header', () => {
    const existingHeader = () => 'custom header';
    const col: DataTableColumnDef<Record<string, unknown>> = {
      id: 'name',
      label: 'Name',
      sortable: true,
      header: existingHeader,
    };

    const [result] = applySortHeaders([col]);

    expect(result.header).toBe(existingHeader);
  });
});

describe('getExportableColumns', () => {
  it('propagates numeric: true from the column def, so an ordinary list export formats it as an unquoted number', () => {
    const cols: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'total', label: 'Total', exportable: true, numeric: true },
    ];

    const [result] = getExportableColumns(cols);

    expect(result.numeric).toBe(true);
  });

  it('omits numeric when the column does not declare it (unchanged behavior)', () => {
    const cols: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'name', label: 'Name', exportable: true },
    ];

    const [result] = getExportableColumns(cols);

    expect(result.numeric).toBeUndefined();
  });

  it('omits numeric when the column explicitly declares numeric: false', () => {
    const cols: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'code', label: 'Code', exportable: true, numeric: false },
    ];

    const [result] = getExportableColumns(cols);

    expect(result.numeric).toBeUndefined();
  });
});

describe('getFilterableColumns', () => {
  const columns: DataTableColumnDef<Record<string, unknown>>[] = [
    { id: 'name', label: 'Name', filterable: true, filter: { type: 'text' } },
    { id: 'amount', label: () => 'Amount', filterable: true, filter: { type: 'number' } },
    {
      id: 'status',
      label: 'Status',
      filterable: true,
      filter: { type: 'enum', options: ['open', 'paid'], i18nPrefix: 'a.b.Status' },
    },
    {
      id: 'legalEntity.name',
      label: 'Legal entity',
      filterable: true,
      filter: { type: 'relation', field: 'legalEntityId' },
    },
    {
      id: 'customField.d1',
      label: 'Custom',
      filterable: true,
      filter: { type: 'text' },
      customField: { definitionId: 'd1', type: 'number' },
    },
    { id: 'hidden', label: 'Hidden' },
    { id: 'off', label: 'Off', filterable: false },
  ];

  it('returns key, label, filter and operators of each filterable column only', () => {
    expect(getFilterableColumns(columns)).toEqual([
      {
        key: 'name',
        label: 'Name',
        filter: { type: 'text' },
        operators: ['contains', 'equals', 'startsWith', 'endsWith'],
      },
      {
        key: 'amount',
        label: 'Amount',
        filter: { type: 'number' },
        operators: ['equals', 'between'],
      },
      {
        key: 'status',
        label: 'Status',
        filter: { type: 'enum', options: ['open', 'paid'], i18nPrefix: 'a.b.Status' },
        operators: ['in', 'notIn'],
      },
      {
        key: 'legalEntity.name',
        label: 'Legal entity',
        filter: { type: 'relation', field: 'legalEntityId' },
        operators: ['in', 'notIn'],
      },
      {
        key: 'customField.d1',
        label: 'Custom',
        filter: { type: 'text' },
        operators: ['contains', 'equals', 'startsWith', 'endsWith', 'greaterThan', 'lessThan'],
      },
    ]);
  });
});

describe('filterOperatorsOf', () => {
  it('returns the per-type set for a static column', () => {
    expect(filterOperatorsOf({ filter: { type: 'date' } })).toEqual(['between']);
    expect(filterOperatorsOf({ filter: { type: 'textArray' } })).toEqual(['contains']);
  });

  it('returns the six pre-change operators for a custom-field column whatever its filter type', () => {
    expect(
      filterOperatorsOf({
        filter: { type: 'text' },
        customField: { definitionId: 'd1', type: 'date' },
      }),
    ).toEqual(['contains', 'equals', 'startsWith', 'endsWith', 'greaterThan', 'lessThan']);
  });
});

describe('derivePinningState', () => {
  it('maps sticky left to start and sticky right to end, in declaration order', () => {
    const columns: DataTableColumnDef<{ a: string }>[] = [
      { id: 'a', sticky: 'left' },
      { id: 'b' },
      { id: 'c', sticky: 'right' },
      { id: 'd', sticky: 'left' },
    ];

    expect(derivePinningState(columns)).toEqual({ start: ['a', 'd'], end: ['c'] });
  });

  it('seeds empty regions when no column declares sticky', () => {
    expect(derivePinningState([{ id: 'a' }])).toEqual({ start: [], end: [] });
  });
});
