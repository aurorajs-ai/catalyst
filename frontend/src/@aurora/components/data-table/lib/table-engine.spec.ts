import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  FlexRender,
  flexRenderComponent,
  injectFlexRenderContext,
  injectTable,
  type CellContext,
} from '@tanstack/angular-table';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  AuroraRender,
  auroraRenderComponent,
  auroraTableFeatures,
  injectAuroraRenderContext,
  type AuroraCellContext,
  type AuroraFeatures,
} from './table-engine';

interface Row {
  id: string;
  name: string;
}

describe('table-engine facade', () => {
  it('re-exports the engine rendering helpers as the very same references', () => {
    expect(auroraRenderComponent).toBe(flexRenderComponent);
    expect(injectAuroraRenderContext).toBe(injectFlexRenderContext);
    expect(AuroraRender).toBe(FlexRender);
  });

  it('builds a table that exposes every operation of the shared feature set', () => {
    const table = TestBed.runInInjectionContext(() =>
      injectTable<AuroraFeatures, Row>(() => ({
        features: auroraTableFeatures,
        data: [{ id: '1', name: 'a' }],
        columns: [{ id: 'name', accessorKey: 'name' }],
      })),
    );
    const column = table.getColumn('name');
    expect(column).toBeDefined();

    expect(typeof column?.getSize).toBe('function');
    expect(typeof column?.pin).toBe('function');
    expect(typeof column?.getIsPinned).toBe('function');
    expect(typeof column?.getIsSorted).toBe('function');
    expect(typeof column?.toggleVisibility).toBe('function');
    expect(typeof column?.setFilterValue).toBe('function');
    expect(typeof table.toggleAllRowsSelected).toBe('function');
    expect(typeof table.setPageIndex).toBe('function');
    expect(typeof table.setColumnOrder).toBe('function');
  });

  it('pins the aliases without a features parameter', () => {
    expectTypeOf<AuroraCellContext<Row>>().toEqualTypeOf<
      CellContext<AuroraFeatures, Row, unknown>
    >();
  });
});
