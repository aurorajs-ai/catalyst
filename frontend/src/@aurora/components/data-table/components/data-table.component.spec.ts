/**
 * Unit tests for DataTable utility methods.
 *
 * Strategy: override the component to strip all Spartan/TanStack/DOM-heavy imports
 * so the component class can be instantiated in JSDOM without canvas crashes.
 * Tests call the protected methods directly via bracket notation.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { Header } from '@tanstack/angular-table';
import type { DataTableColumnDef } from '../types';
import { DataTable } from './data-table.component';

/** Build a minimal fake Header<T, unknown> with the given meta on its columnDef. */
function fakeHeader(meta: Record<string, unknown> | undefined): Header<unknown[], unknown> {
  return {
    column: {
      columnDef: { meta } as DataTableColumnDef<unknown[]>,
      getIsPinned: () => false,
      getStart: () => 0,
      getAfter: () => 0,
    },
    colSpan: 1,
    isPlaceholder: false,
    getContext: () => ({}) as ReturnType<Header<unknown[], unknown>['getContext']>,
  } as unknown as Header<unknown[], unknown>;
}

describe('DataTable — isHeaderRightAligned()', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTable] });
    // Strip heavy Spartan / TanStack template imports to allow instantiation in JSDOM.
    TestBed.overrideComponent(DataTable, { set: { imports: [], template: '' } });
  });

  it('returns true when meta.headerAlign is "right"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({ headerAlign: 'right' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(true);
  });

  it('returns false when meta.headerAlign is absent', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({});

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  it('returns false when meta is undefined', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader(undefined);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  it('returns false when meta.headerAlign is "left"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({ headerAlign: 'left' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });
});
