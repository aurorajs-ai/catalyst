/**
 * Unit tests for column-helpers utilities.
 *
 * `applySortHeaders` is tested to verify it forwards `align` into the
 * `SortButton` flexRenderComponent inputs when the column declares it.
 */
import { flexRenderComponent } from '@tanstack/angular-table';
import type { DataTableColumnDef } from '../types';
import { applySortHeaders } from './column-helpers';

describe('applySortHeaders', () => {
  it('passes align to SortButton inputs when column declares align: "right"', () => {
    const col: DataTableColumnDef<unknown> = {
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
    const col: DataTableColumnDef<unknown> = {
      id: 'name',
      label: 'Name',
      sortable: true,
    };

    const [result] = applySortHeaders([col]);

    const descriptor = (result.header as () => ReturnType<typeof flexRenderComponent>)();
    expect((descriptor as { inputs?: Record<string, unknown> }).inputs?.['align']).toBeUndefined();
  });

  it('does not add a header to a non-sortable column', () => {
    const col: DataTableColumnDef<unknown> = {
      id: 'name',
      label: 'Name',
      sortable: false,
    };

    const [result] = applySortHeaders([col]);

    expect(result.header).toBeUndefined();
  });

  it('does not override an explicitly set header', () => {
    const existingHeader = () => 'custom header';
    const col: DataTableColumnDef<unknown> = {
      id: 'name',
      label: 'Name',
      sortable: true,
      header: existingHeader,
    };

    const [result] = applySortHeaders([col]);

    expect(result.header).toBe(existingHeader);
  });
});
