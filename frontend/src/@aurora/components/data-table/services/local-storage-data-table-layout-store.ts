import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import type { TableId } from '../types';
import { DataTableLayoutStore, type ColumnLayout } from './data-table-layout-store';

const STORAGE_KEY_PREFIX = 'au-data-table-state';

function storageKey(tableId: TableId): string {
  return `${STORAGE_KEY_PREFIX}:${tableId}`;
}

/** Scaffold adapter: the layout stays in this browser, under the key earlier versions used. */
@Injectable()
export class LocalStorageDataTableLayoutStore extends DataTableLayoutStore {
  load(tableId: TableId): Observable<ColumnLayout | null> {
    try {
      const raw = localStorage.getItem(storageKey(tableId));
      if (!raw) return of(null);

      const parsed = JSON.parse(raw) as Partial<ColumnLayout>;
      if (!parsed.columnPinning || !parsed.columnVisibility || !parsed.columnOrder) return of(null);

      return of(parsed as ColumnLayout);
    } catch {
      return of(null);
    }
  }

  save(tableId: TableId, layout: ColumnLayout): void {
    try {
      localStorage.setItem(storageKey(tableId), JSON.stringify(layout));
    } catch {
      // Quota or blocked storage: the layout simply is not kept.
    }
  }

  clear(tableId: TableId): void {
    try {
      localStorage.removeItem(storageKey(tableId));
    } catch {
      // Blocked storage: nothing to clear.
    }
  }
}
